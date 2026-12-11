export type Role = 'USER' | 'ADMIN'
export interface User { id: string; name: string; email: string; role: Role; createdAt: string; updatedAt: string }
export interface Event { id: string; eventCode: string; title: string; description: string; location: string; eventDate: string; totalSeats: number; availableSeats: number; ticketPrice: string; createdAt: string; updatedAt: string }
export interface Booking { id: string; userId: string; eventId: string; numberOfTickets: number; totalPrice: string; status: 'CONFIRMED' | 'CANCELLED'; bookedAt: string; cancelledAt: string | null; event: Pick<Event, 'id' | 'eventCode' | 'title' | 'location' | 'eventDate' | 'ticketPrice'>; user?: Pick<User, 'id' | 'name' | 'email'> }
export interface Page<T> { items: T[]; pagination: { page: number; limit: number; total: number; totalPages: number } }
export interface ApiResponse<T> { success: true; message: string; data: T }
export interface EventInput { eventCode: string; title: string; description: string; location: string; eventDate: string; totalSeats: number; availableSeats: number; ticketPrice: number }
