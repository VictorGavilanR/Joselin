/** What leaving a form would do: interrupt a save, lose changes or nothing. */
export type LeaveStatus = 'saving' | 'unsaved' | 'clean'

/** Exposed by the open form, so `AppLayout` can guard every way out of it. */
export interface FormHandle {
  getLeaveStatus: () => LeaveStatus
}
