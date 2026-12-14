import {z} from 'zod'

export const shipmentStatusEnum=z.enum(['PENDING','DISPATCHED','IN_TRANSIT','DELIVERED'])


export const createShipmentSchema=z.object({
trackingCode:z.string().min(4,'Tracking code must be at least 4 characters long'),
destination:z.string().min(3,'Destination must be at least 3 characters long'),
weight_kg:z.number().positive('Weight must be a positive number'),
})

export const updateShipmentSchema=z.object({
    status:shipmentStatusEnum,
    destination:z.string().min(3,'Destination must be at least 3 characters long').optional(),  
})

export const getShipmentSchema=z.object({
status:shipmentStatusEnum.optional(),
page:z.coerce.number().int().min(1).default(1),
limit:z.coerce.number().int().min(10).max(50).default(10),
})

export type createShipmentInput=z.infer<typeof createShipmentSchema>
export type updateShipmentInput=z.infer<typeof updateShipmentSchema>