import { Prisma } from "@prisma/client";
import { EventService } from "../../src/modules/events/event.service";
import type { EventRepository } from "../../src/modules/events/event.repository";
import { ApiError } from "../../src/utils/ApiError";
import { makeCreateEventInput, makeEventRecord } from "../fixtures/event.factory";

describe("EventService", () => {
  it("creates an event through its repository abstraction", async () => {
    const input = makeCreateEventInput();
    const create = jest.fn().mockResolvedValue(makeEventRecord());
    const repository = {
      create,
      findById: jest.fn(),
      list: jest.fn(),
      update: jest.fn(),
      delete: jest.fn()
    } satisfies EventRepository;
    const service = new EventService(repository);

    await expect(service.createEvent(input)).resolves.toEqual(makeEventRecord());
    expect(create).toHaveBeenCalledWith(input);
  });

  it("translates a unique event-code constraint into a conflict", async () => {
    const duplicate = new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      { code: "P2002", clientVersion: "test", meta: { target: ["eventCode"] } }
    );
    const service = new EventService({
      create: jest.fn().mockRejectedValue(duplicate),
      findById: jest.fn(),
      list: jest.fn(),
      update: jest.fn(),
      delete: jest.fn()
    } satisfies EventRepository);

    await expect(service.createEvent(makeCreateEventInput())).rejects.toMatchObject({
      statusCode: 409,
      code: "DUPLICATE_EVENT_CODE"
    } satisfies Partial<ApiError>);
  });

  it("does not allow event capacity below seats already booked", async () => {
    const current = makeEventRecord({ totalSeats: 10, availableSeats: 4 });
    const service = new EventService({
      create: jest.fn(),
      findById: jest.fn().mockResolvedValue(current),
      list: jest.fn(),
      update: jest.fn(),
      delete: jest.fn()
    } satisfies EventRepository);

    await expect(service.updateEvent(current.id, { totalSeats: 5 })).rejects.toMatchObject({
      statusCode: 409,
      code: "SEAT_CAPACITY_CONFLICT"
    });
  });
});
