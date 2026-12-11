import type { RequestHandler } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import { ApiResponse } from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { paginationMeta } from "../../utils/pagination";
import type { CreateEventInput, ListEventsQuery, UpdateEventInput } from "./event.validation";
import type { EventService } from "./event.service";

export const createEventController = (eventService: EventService) =>
  asyncHandler<ParamsDictionary, unknown, CreateEventInput>(
    async (req, res) => {
      const event = await eventService.createEvent(req.body);
      res
        .status(201)
        .json(new ApiResponse("Event created successfully", event));
    }
  ) satisfies RequestHandler<ParamsDictionary, unknown, CreateEventInput>;

export const listEventsController = (eventService: EventService) =>
  asyncHandler(async (_req, res) => {
    const query = res.locals.validatedQuery as ListEventsQuery;
    const result = await eventService.listEvents(query);
    res.status(200).json(new ApiResponse("Events retrieved successfully", {
      items: result.items,
      pagination: paginationMeta(query.page, query.limit, result.total)
    }));
  });

export const getEventController = (eventService: EventService) =>
  asyncHandler(async (req, res) => {
    const params = res.locals.validatedParams as { id: string };
    const event = await eventService.getEvent(params.id);
    res.status(200).json(new ApiResponse("Event retrieved successfully", event));
  });

export const updateEventController = (eventService: EventService) =>
  asyncHandler(async (req, res) => {
    const params = res.locals.validatedParams as { id: string };
    const event = await eventService.updateEvent(params.id, req.body as UpdateEventInput);
    res.status(200).json(new ApiResponse("Event updated successfully", event));
  });

export const deleteEventController = (eventService: EventService) =>
  asyncHandler(async (req, res) => {
    const params = res.locals.validatedParams as { id: string };
    await eventService.deleteEvent(params.id);
    res.status(200).json(new ApiResponse("Event deleted successfully", null));
  });
