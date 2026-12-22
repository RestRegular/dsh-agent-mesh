# Agent mesh

Multi-lead session coordination for DeepSeek Harness.

## What it does

- **Sidebar panel**: a dedicated "Agent mesh" entry lists all leads, their bound members, unassigned sessions and a delivery timeline. Clicking a session opens it in the conversation view.
- **User-controlled roster**: only the user can set a session as lead or bind an existing session to a lead. Leads cannot grant themselves authority or bind existing sessions.
- **Agent messaging**: any session can read another session's assistant replies and send a message; delivery returns only the result, never waits for a reply. Default delivery is `steer` (interrupt) with `queue` available.
- **Lead driving**: leads can add members (create a new fully provisioned session bound to themselves), dispatch tasks to bound members, force-stop them, archive them, and refresh themselves or a member.
- **Long-run reliability**: newly created sessions receive the `danger-full-access` permission preset (`sandbox: danger-full-access`, `approval: never`) so unattended agents never block on approval prompts, plus an identity prompt with memory scope rules. Context pressure is monitored; leads receive a refresh alert when a session approaches its context limit, with `mesh_refresh_self` / `mesh_refresh_member` transferring roles, bindings and handoff summaries.

## Agent tools

Communication: `mesh_list_sessions`, `mesh_read_replies`, `mesh_send_message`.

Lead driving: `mesh_add_member`, `mesh_dispatch`, `mesh_stop_member`, `mesh_archive_member`, `mesh_refresh_self`, `mesh_refresh_member`.

Driving tools are guarded: only the calling lead's bound members may be driven.

## Notes

- Reply messages are ordinary messages that quote the relevant context; there is no dedicated reply tool.
- Permission fixes for manually bound existing sessions are exposed in the panel as a user action; the plugin does not silently change a user-chosen permission preset on existing sessions.
- Roster and delivery records are stored in the plugin's own configuration row.
