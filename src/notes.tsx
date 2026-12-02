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
import { request } from "./api";

type Note = {
  id: string;
  title: string;
  description?: string;
  project_id?: string;
  labels?: string[];
};
type Project = { id: string; name: string };

function CreateNote(props: { onCreated: () => void }) {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => {
    void request<{ projects: Project[] }>("/projects").then((r) =>
      setProjects(r.projects),
    );
  }, []);
  async function submit(v: {
    title: string;
    description: string;
    project: string;
  }) {
    try {
      await request("/notes", {
        method: "POST",
        body: JSON.stringify({
          title: v.title,
          description: v.description,
          ...(v.project ? { project_id: v.project } : {}),
        }),
      });
      await showToast({ style: Toast.Style.Success, title: "Note Created" });
      props.onCreated();
    } catch (e) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could Not Create Note",
        message: String(e),
      });
    }
  }
  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Create Note" onSubmit={submit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="title" title="Title" autoFocus />
      <Form.TextArea id="description" title="Markdown Content" />
      <Form.Dropdown id="project" title="Project">
        <Form.Dropdown.Item value="" title="Personal Note" />
        {projects.map((p) => (
          <Form.Dropdown.Item key={p.id} value={p.id} title={p.name} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  async function refresh() {
    setLoading(true);
    try {
      const r = await request<{ notes: Note[] }>("/notes");
      setNotes(r.notes.filter((n) => !n.id.startsWith("deleted")));
    } catch (e) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could Not Load Notes",
        message: String(e),
      });
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  if (creating)
    return (
      <CreateNote
        onCreated={() => {
          setCreating(false);
          void refresh();
        }}
      />
    );
  return (
    <List isLoading={loading} searchBarPlaceholder="Search Notes">
      <List.EmptyView
        title="No Notes"
        actions={
          <ActionPanel>
            <Action title="Create Note" onAction={() => setCreating(true)} />
          </ActionPanel>
        }
      />
      <List.Section title="Notes">
        {notes.map((n) => (
          <List.Item
            key={n.id}
            title={n.title}
            subtitle={n.description?.slice(0, 100)}
            actions={
              <ActionPanel>
                <Action
                  title="Append to Note"
                  onAction={async () => {
                    const text = await import("@raycast/api").then((m) =>
                      m.getSelectedText(),
                    );
                    if (text)
                      await request(
                        `/notes/${encodeURIComponent(n.id)}/append`,
                        { method: "POST", body: JSON.stringify({ text }) },
                      );
                    await showToast({
                      style: Toast.Style.Success,
                      title: "Content Appended",
                    });
                  }}
                />
                <Action
                  title="Delete Note"
                  style={Action.Style.Destructive}
                  onAction={async () => {
                    if (
                      await confirmAlert({
                        title: "Move Note to Trash?",
                        message: n.title,
                      })
                    ) {
                      await request(`/notes/${encodeURIComponent(n.id)}`, {
                        method: "DELETE",
                      });
                      await refresh();
                    }
                  }}
                />
                <Action title="Refresh" onAction={refresh} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
      <List.EmptyView title="" />
      <List.Item
        title="Create Note"
        actions={
          <ActionPanel>
            <Action title="Create Note" onAction={() => setCreating(true)} />
          </ActionPanel>
        }
      />
    </List>
  );
}
