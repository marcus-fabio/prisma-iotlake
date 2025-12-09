export interface SaveEquipmentDataParams {
  id: string;
  equipmentId: string;
  deviceId: string;
  variable: string;
  value: string;
  time?: Date;
  group?: string;
  location?: any;
  metadata?: any;
  ttl?: number;
}

export interface BucketDynamoClientConfig {
  credentials?: {
    accessKeyId: string;
    secretAccessKey: string;
  };
  tableName?: string;
  region?: string;
}

export interface QueryOptions {
  limit?: number;
  order?: "asc" | "desc";
}