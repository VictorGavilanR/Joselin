import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Escribe tu correo.')
    // Same format rule the browser applies to `type="email"`.
    .pipe(z.email({ pattern: z.regexes.html5Email, error: 'Escribe un correo válido.' })),
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

export type LoginValues = z.infer<typeof loginSchema>
