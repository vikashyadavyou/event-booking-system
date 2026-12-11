import type { CreateEventInput } from "../../src/modules/events/event.validation";
import type { EventRecord } from "../../src/modules/events/event.repository";

export const makeCreateEventInput = (
  overrides: Partial<CreateEventInput> = {}
): CreateEventInput => ({
  eventCode: "CONF-2027",
  title: "Developer Conference",
  description: "A conference for software developers.",
  location: "Bengaluru, India",
  eventDate: new Date("2099-10-12T03:30:00.000Z"),
  totalSeats: 300,
  availableSeats: 300,
  ticketPrice: 1499.5,
  ...overrides
});

export const makeEventRecord = (
  overrides: Partial<EventRecord> = {}
): EventRecord => ({
  id: "c69c2a85-54e6-40c3-8799-9861e2b61a57",
  ...makeCreateEventInput(),
  ticketPrice: "1499.50",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  ...overrides
});
