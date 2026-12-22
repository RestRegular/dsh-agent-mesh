# dsh-agent-mesh

A Host + Client bundle for DeepSeek Harness that lets agents communicate across sessions and lets multiple user-designated leads drive their own bound members.

## Install

Install from npm or from a local directory via **Plugins → Add plugin**, then enable the `dsh-agent-mesh` row.

## Usage

1. Open the **Agent mesh** sidebar entry.
2. Select a session and choose **Set as lead**. Repeat for as many leads as needed.
3. Bind existing sessions to a lead, or let a lead call `mesh_add_member` to create and bind a fresh member.
4. Agents can call `mesh_send_message` to any session and `mesh_read_replies` to read any session's assistant replies.
5. When context grows long, the lead receives a refresh alert and can call `mesh_refresh_self` or `mesh_refresh_member`.

## Design

See [docs/DESIGN.md](docs/DESIGN.md) for the full design, API mapping and rationale.
