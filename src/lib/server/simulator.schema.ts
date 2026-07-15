import { z } from 'zod'

export const SetRpsSchema = z.object({
  rps: z.number().finite().min(0).max(1000),
})
