import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import { Router } from "express";
import { z } from "zod";
import { getDocumentClient } from "./aws.js";
import { getUserSub, requireUser } from "./auth.js";
import { ApiError } from "./errors.js";

const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  college: z.string().trim().min(1).max(160),
  course: z.string().trim().min(1).max(120),
  year: z.number().int().min(1).max(10),
  interests: z.array(z.string().trim().min(1).max(40)).max(20),
  bio: z.string().trim().max(500),
  discoverable: z.boolean().default(false),
});

const bookmarkSchema = z.object({
  kind: z.enum(["notice", "opportunity"]),
  itemId: z.string().trim().min(1).max(100),
});

const availabilitySchema = z.object({
  slots: z
    .array(
      z
        .string()
        .regex(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)-(9|10|11|12|13|14|15|16)$/),
    )
    .max(56),
});

export const studentDataRouter = Router();
studentDataRouter.use(requireUser);

studentDataRouter.get("/profile", async (request, response) => {
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const result = await client.send(
    new GetCommand({
      TableName: tableName,
      Key: { PK: `PROFILE#${userSub}`, SK: "PROFILE" },
    }),
  );
  response.json({ profile: result.Item ?? null });
});

studentDataRouter.put("/profile", async (request, response) => {
  const profile = profileSchema.parse(request.body);
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const item = {
    PK: `PROFILE#${userSub}`,
    SK: "PROFILE",
    entity: "profile",
    userId: userSub,
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  await client.send(new PutCommand({ TableName: tableName, Item: item }));
  response.json({ profile: item });
});

studentDataRouter.get("/profiles", async (request, response) => {
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const profiles: Record<string, unknown>[] = [];
  let lastKey: Record<string, unknown> | undefined;
  do {
    const result = await client.send(
      new ScanCommand({
        TableName: tableName,
        FilterExpression:
          "entity = :profile AND discoverable = :discoverable AND PK <> :own",
        ExpressionAttributeValues: {
          ":profile": "profile",
          ":discoverable": true,
          ":own": `PROFILE#${userSub}`,
        },
        ProjectionExpression:
          "#pk, #sk, #entity, #userId, #name, #college, #course, #year, #interests, #bio",
        ExpressionAttributeNames: {
          "#pk": "PK",
          "#sk": "SK",
          "#entity": "entity",
          "#userId": "userId",
          "#name": "name",
          "#college": "college",
          "#course": "course",
          "#year": "year",
          "#interests": "interests",
          "#bio": "bio",
        },
        ExclusiveStartKey: lastKey,
      }),
    );
    profiles.push(...(result.Items ?? []));
    lastKey = result.LastEvaluatedKey;
  } while (lastKey);
  response.json({ profiles });
});

studentDataRouter.get("/bookmarks", async (request, response) => {
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const result = await client.send(
    new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
      ExpressionAttributeValues: {
        ":pk": `USER#${userSub}`,
        ":prefix": "BOOKMARK#",
      },
    }),
  );
  response.json({ bookmarks: result.Items ?? [] });
});

studentDataRouter.post("/bookmarks", async (request, response) => {
  const { kind, itemId } = bookmarkSchema.parse(request.body);
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const item = {
    PK: `USER#${userSub}`,
    SK: `BOOKMARK#${kind}#${itemId}`,
    entity: "bookmark",
    kind,
    itemId,
    createdAt: new Date().toISOString(),
  };
  await client.send(new PutCommand({ TableName: tableName, Item: item }));
  response.status(201).json({ bookmark: item });
});

studentDataRouter.delete(
  "/bookmarks/:kind/:itemId",
  async (request, response) => {
    const { kind, itemId } = bookmarkSchema.parse(request.params);
    const { client, tableName } = getDocumentClient();
    const userSub = getUserSub(request);
    await client.send(
      new DeleteCommand({
        TableName: tableName,
        Key: { PK: `USER#${userSub}`, SK: `BOOKMARK#${kind}#${itemId}` },
      }),
    );
    response.status(204).end();
  },
);

studentDataRouter.get("/connections", async (request, response) => {
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const result = await client.send(
    new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
      ExpressionAttributeValues: {
        ":pk": `USER#${userSub}`,
        ":prefix": "CONNECTION#",
      },
    }),
  );
  response.json({ connections: result.Items ?? [] });
});

studentDataRouter.post("/connections/:targetId", async (request, response) => {
  const targetId = z.string().min(1).max(128).parse(request.params.targetId);
  const userSub = getUserSub(request);
  if (targetId === userSub) {
    throw new ApiError("You cannot connect with your own profile.", 400);
  }
  const { client, tableName } = getDocumentClient();
  const target = await client.send(
    new GetCommand({
      TableName: tableName,
      Key: { PK: `PROFILE#${targetId}`, SK: "PROFILE" },
      ProjectionExpression: "PK, discoverable",
    }),
  );
  if (!target.Item || target.Item.discoverable !== true) {
    throw new ApiError("That student profile could not be found.", 404);
  }
  const item = {
    PK: `USER#${userSub}`,
    SK: `CONNECTION#${targetId}`,
    entity: "connection",
    targetId,
    createdAt: new Date().toISOString(),
  };
  await client.send(new PutCommand({ TableName: tableName, Item: item }));
  response.status(201).json({ connection: item });
});

studentDataRouter.delete(
  "/connections/:targetId",
  async (request, response) => {
    const targetId = z.string().min(1).max(128).parse(request.params.targetId);
    const { client, tableName } = getDocumentClient();
    const userSub = getUserSub(request);
    await client.send(
      new DeleteCommand({
        TableName: tableName,
        Key: { PK: `USER#${userSub}`, SK: `CONNECTION#${targetId}` },
      }),
    );
    response.status(204).end();
  },
);

studentDataRouter.put("/availability", async (request, response) => {
  const { slots } = availabilitySchema.parse(request.body);
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const profileResult = await client.send(
    new GetCommand({
      TableName: tableName,
      Key: { PK: `PROFILE#${userSub}`, SK: "PROFILE" },
    }),
  );
  const profile = profileResult.Item;
  if (!profile) {
    throw new ApiError(
      "Create your student profile before sharing availability.",
      409,
    );
  }
  const item = {
    ...profile,
    entity: "profile",
    slots: [...new Set(slots)],
    updatedAt: new Date().toISOString(),
  };
  await client.send(new PutCommand({ TableName: tableName, Item: item }));
  response.json({ slots: item.slots });
});

studentDataRouter.get("/availability", async (request, response) => {
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const result = await client.send(
    new GetCommand({
      TableName: tableName,
      Key: { PK: `PROFILE#${userSub}`, SK: "PROFILE" },
      ProjectionExpression: "slots",
    }),
  );
  const slots = Array.isArray(result.Item?.slots)
    ? result.Item.slots.filter(
        (slot): slot is string => typeof slot === "string",
      )
    : [];
  response.json({ slots });
});

studentDataRouter.get("/matches", async (request, response) => {
  const { client, tableName } = getDocumentClient();
  const userSub = getUserSub(request);
  const ownResult = await client.send(
    new GetCommand({
      TableName: tableName,
      Key: { PK: `PROFILE#${userSub}`, SK: "PROFILE" },
    }),
  );
  const ownSlots = new Set(
    Array.isArray(ownResult.Item?.slots)
      ? ownResult.Item.slots.filter(
          (slot): slot is string => typeof slot === "string",
        )
      : [],
  );
  if (!ownResult.Item) {
    throw new ApiError(
      "Create your student profile before finding matches.",
      409,
    );
  }
  if (ownSlots.size === 0) {
    response.json({ matches: [] });
    return;
  }
  const profiles: Record<string, unknown>[] = [];
  let lastKey: Record<string, unknown> | undefined;
  do {
    const result = await client.send(
      new ScanCommand({
        TableName: tableName,
        FilterExpression:
          "entity = :profile AND discoverable = :discoverable AND PK <> :own",
        ExpressionAttributeValues: {
          ":profile": "profile",
          ":discoverable": true,
          ":own": `PROFILE#${userSub}`,
        },
        ExclusiveStartKey: lastKey,
      }),
    );
    profiles.push(...(result.Items ?? []));
    lastKey = result.LastEvaluatedKey;
  } while (lastKey);
  const matches = profiles
    .map((profile) => {
      const slots = Array.isArray(profile.slots)
        ? profile.slots.filter(
            (slot): slot is string => typeof slot === "string",
          )
        : [];
      return {
        profile,
        sharedSlots: slots.filter((slot) => ownSlots.has(slot)),
      };
    })
    .filter((match) => match.sharedSlots.length > 0)
    .sort((left, right) => right.sharedSlots.length - left.sharedSlots.length);
  response.json({ matches });
});
