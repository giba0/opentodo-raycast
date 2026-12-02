import {
  Action,
  ActionPanel,
  Form,
  List,
  Toast,
  confirmAlert,
  showToast,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { request, type Task } from "./api";

type Project = { id: string; name: string };
function EditTask({ task, onSaved }: { task: Task; onSaved: () => void }) {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => {
    void request<{ projects: Project[] }>("/projects").then((r) =>
      setProjects(r.projects),
    );
  }, []);
  async function save(v: {
    title: string;
    description: string;
    project: string;
    priority: string;
    due: string;
  }) {
    try {
      await request(`/tasks/${encodeURIComponent(task.id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: v.title,
          description: v.description || "",
          project_id: v.project || null,
          priority: Number(v.priority) || 0,
          ...(v.due ? { due: { date: v.due } } : { due: null }),
        }),
      });
      await showToast({ style: Toast.Style.Success, title: "Task Updated" });
      onSaved();
    } catch (e) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could Not Update Task",
        message: String(e),
      });
    }
  }
  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Changes" onSubmit={save} />
        </ActionPanel>
      }
    >
      <Form.TextField id="title" title="Task" defaultValue={task.title} />
      <Form.TextArea
        id="description"
        title="Markdown Notes"
        defaultValue={task.description}
      />
      <Form.Dropdown
        id="project"
        title="Project"
        defaultValue={task.project_id ?? ""}
      >
        <Form.Dropdown.Item value="" title="Inbox" />
        {projects.map((p) => (
          <Form.Dropdown.Item key={p.id} value={p.id} title={p.name} />
        ))}
      </Form.Dropdown>
      <Form.Dropdown
        id="priority"
        title="Priority"
        defaultValue={String(task.priority ?? 0)}
      >
        {[0, 1, 2, 3, 4].map((v) => (
          <Form.Dropdown.Item
            key={v}
            value={String(v)}
            title={v === 0 ? "No Priority" : `P${v}`}
          />
        ))}
      </Form.Dropdown>
      <Form.TextField
        id="due"
        title="Due Date (YYYY-MM-DD)"
        defaultValue={typeof task.due === "string" ? task.due : ""}
      />
    </Form>
  );
}
function formatDue(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === "string") return value;
  if (typeof value === "object" && value !== null) {
    const due = value as { date?: unknown; time?: unknown; datetime?: unknown };
    if (typeof due.date === "string")
      return `${due.date}${typeof due.time === "string" ? ` ${due.time}` : ""}`;
    if (typeof due.datetime === "string") return due.datetime;
  }
  return undefined;
}
export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Task>();
  async function refresh() {
    setLoading(true);
    try {
      const r = await request<{ tasks: Task[] }>("/tasks");
      setTasks(r.tasks.filter((t) => !t.completed_at && !t.deleted_at));
    } catch (e) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could Not Load Tasks",
        message: String(e),
      });
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  if (editing)
    return (
      <EditTask
        task={editing}
        onSaved={() => {
          setEditing(undefined);
          void refresh();
        }}
      />
    );
  async function complete(t: Task) {
    try {
      await request(`/tasks/${encodeURIComponent(t.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ completed_at: Date.now() }),
      });
      setTasks((a) => a.filter((x) => x.id !== t.id));
      await showToast({
        style: Toast.Style.Success,
        title: "Task Completed",
        message: t.title,
      });
    } catch (e) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could Not Complete Task",
        message: String(e),
      });
    }
  }
  return (
    <List isLoading={loading} searchBarPlaceholder="Filter Tasks">
      <List.EmptyView title="No Open Tasks" />
      <List.Section title={`Open Tasks · ${tasks.length}`}>
        {tasks.map((t) => (
          <List.Item
            key={t.id}
            title={t.title}
            subtitle={t.description}
            accessories={[
              ...(t.priority ? [{ text: `P${t.priority}` }] : []),
              ...(t.estimate_minutes
                ? [
                    {
                      text:
                        t.estimate_minutes < 60
                          ? `${t.estimate_minutes}m`
                          : `${Math.floor(t.estimate_minutes / 60)}h${t.estimate_minutes % 60 ? ` ${t.estimate_minutes % 60}m` : ""}`,
                    },
                  ]
                : []),
              ...(formatDue(t.due) ? [{ text: formatDue(t.due)! }] : []),
            ]}
            actions={
              <ActionPanel>
                <Action title="Complete Task" onAction={() => complete(t)} />
                <Action title="Edit Task" onAction={() => setEditing(t)} />
                <Action
                  title="Delete Task"
                  style={Action.Style.Destructive}
                  onAction={async () => {
                    if (
                      await confirmAlert({
                        title: "Move Task to Trash?",
                        message: t.title,
                      })
                    ) {
                      await request(`/tasks/${encodeURIComponent(t.id)}`, {
                        method: "DELETE",
                      });
                      await refresh();
                    }
                  }}
                />
                <Action title="Refresh Tasks" onAction={refresh} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
