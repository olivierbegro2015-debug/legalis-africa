CREATE TRIGGER audit_mission_assigned
  AFTER INSERT OR UPDATE ON public.mission_assignments
  FOR EACH ROW WHEN (NEW.assigned_by IS NOT NULL)
  EXECUTE FUNCTION public.log_audit('mission.assigned', 'mission_assignment', '', 'assigned_by', '');

CREATE TRIGGER audit_mission_unassigned
  AFTER DELETE ON public.mission_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.log_audit('mission.unassigned', 'mission_assignment', '', 'assignee', '');