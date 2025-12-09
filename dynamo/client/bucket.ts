import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import {
  skVarTime,
  skVarValueTime,
  skGroupTime,
  skGroupVarTime,
  skValueTime,
} from "../helpers";
import {
  type BucketDynamoClientConfig,
  type SaveEquipmentDataParams,
  type QueryOptions,
} from "../types";

export class BucketDynamoClient {
  private client: DynamoDBClient;
  private tableName: string;

  constructor(config?: BucketDynamoClientConfig) {
    this.client = new DynamoDBClient({
      credentials: config?.credentials,
      region: config?.region,
    });
    this.tableName = config?.tableName || "iot-lake-dev-bucket";
  }

  // Equipment operations
  public equipment = {
    save: async (data: SaveEquipmentDataParams) => {
      const now = data.time || new Date();
      const timeISO = now.toISOString();
      const groupValue = data.group || Date.now().toString();

      return await this.client.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            // Primary Keys
            equipment_id: data.equipmentId, // PK
            time: timeISO, // SK
            device_id: data.deviceId, // GSI PK
            id: data.id, // GSI Unique identifier

            // Data attributes
            group: groupValue,
            variable: data.variable,
            value: data.value,
            metadata: data.metadata,
            location: data.location,
            ttl: data.ttl,

            // SKs for LSIs/GSIs
            SK_variable_time: skVarTime(data.variable, now),
            SK_variable_value_time: skVarValueTime(
              data.variable,
              data.value,
              now
            ),
            SK_group_time: skGroupTime(groupValue, now),
            SK_group_variable_time: skGroupVarTime(
              groupValue,
              data.variable,
              now
            ),
            SK_value_time: skValueTime(data.value, now),
          },
        })
      );
    },

    queryByTime: async (equipmentId: string, start?: Date, end?: Date) => {
      const keyCondition =
        start && end
          ? "equipment_id = :id AND #t BETWEEN :start AND :end"
          : "equipment_id = :id";

      const expressionValues: Record<string, any> = {
        ":id": equipmentId,
      };

      const expressionNames: Record<string, string> | undefined =
        start && end ? { "#t": "time" } : undefined;

      if (start && end) {
        expressionValues[":start"] = start.toISOString();
        expressionValues[":end"] = end.toISOString();
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          KeyConditionExpression: keyCondition,
          ExpressionAttributeNames: expressionNames,
          ExpressionAttributeValues: expressionValues,
        })
      );
    },

    queryByVariable: async (
      equipmentId: string,
      variable: string,
      start?: Date,
      end?: Date,
      options?: QueryOptions
    ) => {
      // If no time range provided, query all data for this variable
      const keyCondition =
        start && end
          ? "equipment_id = :id AND SK_variable_time BETWEEN :start AND :end"
          : "equipment_id = :id AND begins_with(SK_variable_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": equipmentId,
      };

      if (start && end) {
        expressionValues[":start"] = skVarTime(variable, start);
        expressionValues[":end"] = skVarTime(variable, end);
      } else {
        expressionValues[":prefix"] = `VAR#${variable}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "lsi_equipment_id_variable_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
          Limit: options?.limit,
          ScanIndexForward: (options?.order || "asc") === "asc",
        })
      );
    },

    queryByVariableValue: async (
      equipmentId: string,
      variable: string,
      value: string,
      start?: Date,
      end?: Date,
      options?: QueryOptions
    ) => {
      const keyCondition =
        start && end
          ? "equipment_id = :id AND SK_variable_value_time BETWEEN :start AND :end"
          : "equipment_id = :id AND begins_with(SK_variable_value_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": equipmentId,
      };

      if (start && end) {
        expressionValues[":start"] = skVarValueTime(variable, value, start);
        expressionValues[":end"] = skVarValueTime(variable, value, end);
      } else {
        expressionValues[":prefix"] = `VAR#${variable}#VALUE#${value}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "lsi_equipment_id_variable_value_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
          Limit: options?.limit,
          ScanIndexForward: (options?.order || "asc") === "asc",
        })
      );
    },

    queryByGroup: async (
      equipmentId: string,
      group: string,
      start?: Date,
      end?: Date
    ) => {
      const keyCondition =
        start && end
          ? "equipment_id = :id AND SK_group_time BETWEEN :start AND :end"
          : "equipment_id = :id AND begins_with(SK_group_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": equipmentId,
      };

      if (start && end) {
        expressionValues[":start"] = skGroupTime(group, start);
        expressionValues[":end"] = skGroupTime(group, end);
      } else {
        expressionValues[":prefix"] = `GROUP#${group}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "lsi_equipment_id_group_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
        })
      );
    },

    queryByValue: async (
      equipmentId: string,
      value: string,
      start?: Date,
      end?: Date,
      options?: QueryOptions
    ) => {
      const keyCondition =
        start && end
          ? "equipment_id = :id AND SK_value_time BETWEEN :start AND :end"
          : "equipment_id = :id AND begins_with(SK_value_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": equipmentId,
      };

      if (start && end) {
        expressionValues[":start"] = skValueTime(value, start);
        expressionValues[":end"] = skValueTime(value, end);
      } else {
        expressionValues[":prefix"] = `VALUE#${value}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "lsi_equipment_id_value_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
          Limit: options?.limit,
          ScanIndexForward: (options?.order || "asc") === "asc",
        })
      );
    },
  };

  // Device operations
  public device = {
    queryByTime: async (deviceId: string, start?: Date, end?: Date) => {
      const keyCondition =
        start && end
          ? "device_id = :id AND #t BETWEEN :start AND :end"
          : "device_id = :id";

      const expressionValues: Record<string, any> = {
        ":id": deviceId,
      };

      const expressionNames: Record<string, string> | undefined =
        start && end ? { "#t": "time" } : undefined;

      if (start && end) {
        expressionValues[":start"] = start.toISOString();
        expressionValues[":end"] = end.toISOString();
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "gsi_device_id_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeNames: expressionNames,
          ExpressionAttributeValues: expressionValues,
        })
      );
    },

    queryByGroup: async (
      deviceId: string,
      group: string,
      start?: Date,
      end?: Date
    ) => {
      const keyCondition =
        start && end
          ? "device_id = :id AND SK_group_time BETWEEN :start AND :end"
          : "device_id = :id AND begins_with(SK_group_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": deviceId,
      };

      if (start && end) {
        expressionValues[":start"] = skGroupTime(group, start);
        expressionValues[":end"] = skGroupTime(group, end);
      } else {
        expressionValues[":prefix"] = `GROUP#${group}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "gsi_device_id_group_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
        })
      );
    },

    queryByGroupVariable: async (
      deviceId: string,
      group: string,
      variable: string,
      start?: Date,
      end?: Date
    ) => {
      const keyCondition =
        start && end
          ? "device_id = :id AND SK_group_variable_time BETWEEN :start AND :end"
          : "device_id = :id AND begins_with(SK_group_variable_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": deviceId,
      };

      if (start && end) {
        expressionValues[":start"] = skGroupVarTime(group, variable, start);
        expressionValues[":end"] = skGroupVarTime(group, variable, end);
      } else {
        expressionValues[":prefix"] = `GROUP#${group}#VAR#${variable}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "gsi_device_id_group_variable_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
        })
      );
    },

    queryByValue: async (
      deviceId: string,
      value: string,
      start?: Date,
      end?: Date,
      options?: QueryOptions
    ) => {
      const keyCondition =
        start && end
          ? "device_id = :id AND SK_value_time BETWEEN :start AND :end"
          : "device_id = :id AND begins_with(SK_value_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": deviceId,
      };

      if (start && end) {
        expressionValues[":start"] = skValueTime(value, start);
        expressionValues[":end"] = skValueTime(value, end);
      } else {
        expressionValues[":prefix"] = `VALUE#${value}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "gsi_device_id_value_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
          Limit: options?.limit,
          ScanIndexForward: (options?.order || "asc") === "asc",
        })
      );
    },

    queryByVariable: async (
      deviceId: string,
      variable: string,
      start?: Date,
      end?: Date
    ) => {
      const keyCondition =
        start && end
          ? "device_id = :id AND SK_variable_time BETWEEN :start AND :end"
          : "device_id = :id AND begins_with(SK_variable_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": deviceId,
      };

      if (start && end) {
        expressionValues[":start"] = skVarTime(variable, start);
        expressionValues[":end"] = skVarTime(variable, end);
      } else {
        expressionValues[":prefix"] = `VAR#${variable}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "gsi_device_id_variable_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
        })
      );
    },

    queryByVariableValue: async (
      deviceId: string,
      variable: string,
      value: string,
      start?: Date,
      end?: Date,
      options?: QueryOptions
    ) => {
      const keyCondition =
        start && end
          ? "device_id = :id AND SK_variable_value_time BETWEEN :start AND :end"
          : "device_id = :id AND begins_with(SK_variable_value_time, :prefix)";

      const expressionValues: Record<string, any> = {
        ":id": deviceId,
      };

      if (start && end) {
        expressionValues[":start"] = skVarValueTime(variable, value, start);
        expressionValues[":end"] = skVarValueTime(variable, value, end);
      } else {
        expressionValues[":prefix"] = `VAR#${variable}#VALUE#${value}#`;
      }

      return this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: "gsi_device_id_variable_value_time",
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionValues,
          Limit: options?.limit,
          ScanIndexForward: (options?.order || "asc") === "asc",
        })
      );
    },
  };
}
