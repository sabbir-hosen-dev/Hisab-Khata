import { toast } from 'sonner'
// One toast API for the whole app (Sonner, themed in Toast.jsx). Never use alert/confirm/prompt.
export const notify = {
  success: (m, o) => toast.success(m, o),
  error: (m, o) => toast.error(m, o),
  warning: (m, o) => toast.warning(m, o),
  info: (m, o) => toast.info(m, o),
  dismiss: (id) => toast.dismiss(id),
}
