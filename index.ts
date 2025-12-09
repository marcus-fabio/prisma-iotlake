import {
  PrismaClient as IotlakePrismaClient,
  Prisma as IotlakePrisma,
} from ".prisma/client/iotlake";
import {
  PrismaClient as BucketPrismaClient,
  Prisma as BucketPrisma,
} from ".prisma/client/bucket";
import { BucketDynamoClient } from "./dynamo/client/bucket";
import type {
  BucketDynamoClientConfig,
  SaveEquipmentDataParams,
  QueryOptions,
} from "./dynamo/types";

let iotlakePrismaClient: IotlakePrismaClient | null = null;
let bucketPrismaClient: BucketPrismaClient | null = null;
let bucketDynamoClient: BucketDynamoClient | null = null;

export function getIotlakePrismaClient(
  datasourceUrl: string,
  log?: IotlakePrisma.LogLevel[]
): IotlakePrismaClient {
  if (iotlakePrismaClient) return iotlakePrismaClient;
  iotlakePrismaClient = new IotlakePrismaClient({ datasourceUrl, log });
  return iotlakePrismaClient;
}

export function getBucketPrismaClient(
  datasourceUrl: string,
  log?: BucketPrisma.LogLevel[]
): BucketPrismaClient {
  if (bucketPrismaClient) return bucketPrismaClient;
  bucketPrismaClient = new BucketPrismaClient({ datasourceUrl, log });
  return bucketPrismaClient;
}

export function getBucketDynamoClient(
  config?: BucketDynamoClientConfig
): BucketDynamoClient {
  if (bucketDynamoClient) return bucketDynamoClient;
  bucketDynamoClient = new BucketDynamoClient(config);
  return bucketDynamoClient;
}

export {
  IotlakePrismaClient,
  IotlakePrisma,
  BucketPrismaClient,
  BucketPrisma,
  BucketDynamoClient,
  type BucketDynamoClientConfig,
  type SaveEquipmentDataParams,
  type QueryOptions,
};

export type * as IotlakeTypes from ".prisma/client/iotlake";
export type * as BucketTypes from ".prisma/client/bucket";
