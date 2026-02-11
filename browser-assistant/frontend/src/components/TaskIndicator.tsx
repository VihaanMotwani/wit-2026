import type { TaskInfo } from "../types";

interface TaskIndicatorProps {
  task: TaskInfo;
}

const STATUS_ICONS: Record<TaskInfo["status"], string> = {
  running: "",
  completed: "\u2713",
  failed: "\u2717",
};

const STATUS_PREFIX: Record<TaskInfo["status"], string> = {
  running: "Running",
  completed: "Completed",
  failed: "Failed",
};

export function TaskIndicator({ task }: TaskIndicatorProps) {
  return (
    <div
      className="task-indicator"
      data-status={task.status}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {task.status === "running" ? (
        <span className="task-spinner" aria-hidden="true" />
      ) : (
        <span aria-hidden="true">{STATUS_ICONS[task.status]}</span>
      )}
      <span>
        <strong>{STATUS_PREFIX[task.status]}:</strong> {task.task}
        {task.result && ` — ${task.result}`}
      </span>
    </div>
  );
}
