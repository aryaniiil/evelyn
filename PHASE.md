PHASE 00

Foundation



Harness acquisition, environment setup \& tool discovery



Objective: Prepare the complete development environment before modifying the agent.



Tasks:

\- Clone the official DeepSeek Harness repository.

\- Inspect its architecture, plugin system, agent loop and model adapters.

\- Identify reusable packages instead of rebuilding existing functionality.

\- Install dependencies and verify the default agent works.

\- Configure multi-model providers, API keys and prompt caching.

\- Inspect available computer-use, browser-use, shell, SSH and background-job capabilities.

\- Set up Git, logging, testing and debugging infrastructure.

\- Establish a modular Evelyn workspace and development branch.

Deliverable: A working DeepSeek Harness installation with a documented inventory of reusable components and missing capabilities.



PHASE 01

Identity

Personality engine \& personal knowledge book

\- Persistent Evelyn identity and behavioural rules.

\- User profile containing name, email, skills, preferences and important information.

\- Episodic memory for conversations, decisions and experiences.

\- Semantic knowledge retrieval.

\- Memory creation, correction, expiry and deletion workflows.

\- Source attribution and confidence tracking.

\- Separate user preferences from Evelyn's personality.

\- Context assembly and memory-aware prompting.

Deliverable: An agent that understands who it is, who it assists and how it should behave.



PHASE 02

Computer intelligence

Universal computer operator

\- Mouse and keyboard control.

\- Screenshot and visual understanding.

\- Browser automation.

\- Desktop application interaction.

\- Terminal and filesystem access.

\- Window and process management.

\- Clipboard and document operations.

\- Error detection and recovery.

\- Human approval for sensitive actions.

Deliverable: Evelyn can operate a computer, not merely generate code.



PHASE 03

Engineering

Advanced autonomous coding agent

\- Repository exploration and architecture analysis.

\- Multi-file editing and patch management.

\- Planning and task decomposition.

\- Automated debugging and error recovery.

\- Test generation and execution.

\- Git operations and branch management.

\- Code review and refactoring.

\- Dependency and package management.

\- Parallel task execution where useful.

\- Project-specific AGENTS.md instructions.

Deliverable: Evelyn can independently implement, debug, test and review software.



PHASE 04

Security research

Reverse engineering, penetration testing \& defensive verification

\- Static and dynamic code analysis.

\- Binary and executable inspection.

\- Protocol and API analysis.

\- Dependency vulnerability scanning.

\- Web application security testing.

\- Authentication and authorisation testing.

\- Configuration and secrets auditing.

\- Threat modelling.

\- Sandbox-based testing.

\- Security report generation.

\- Final verification of code changes and deployment configurations.

Suggested tools to investigate:

\- Ghidra — binary reverse engineering.

\- JADX — Android application analysis.

\- Frida — dynamic instrumentation.

\- Burp Suite Community — web security testing.

\- OWASP ZAP — web vulnerability testing.

\- Semgrep — static code analysis.

\- Trivy — container and dependency scanning.

\- Nmap — authorised network discovery.

Deliverable: A security research and verification capability for software and systems you own or have explicit permission to assess.



PHASE 05

Communication

Mobile application \& remote command interface

\- Mobile chat interface.

\- Voice input and output.

\- Text and file attachments.

\- Task submission and cancellation.

\- Live execution streaming.

\- Approval notifications.

\- Device presence monitoring.

\- Persistent conversations.

\- Remote desktop session access where authorised.

Deliverable: Control Evelyn from anywhere using your phone.



PHASE 06

Infrastructure

Local + cloud execution architecture

\- Lightweight local PC daemon.

\- Authenticated persistent device connection.

\- Cloud execution environments using AWS ECS/Fargate.

\- S3-backed workspace and artifact storage.

\- PostgreSQL-backed memory and task state.

\- Execution routing based on device availability.

\- Git repository synchronisation.

\- Environment isolation.

\- Recovery from interrupted tasks.

\- Cost and resource monitoring.

Deliverable: Evelyn continues working even when your main computer is unavailable.



PHASE 07

Automation

Personal assistant \& workflow automation

\- Email and calendar integrations.

\- Scheduled tasks and reminders.

\- Document generation and organisation.

\- Web research and information gathering.

\- Application and account workflows.

\- Project and deadline tracking.

\- Event-triggered automations.

\- Background monitoring.

\- Custom reusable skills.

Deliverable: Evelyn can handle recurring digital work rather than waiting for individual instructions.



PHASE 08

Intelligence

Self-improving agent ecosystem

\- Dynamic model routing.

\- Cost and latency optimisation.

\- Model capability evaluation.

\- Context compression and prompt-cache optimisation.

\- Custom plugin creation.

\- Agent-generated workflow proposals.

\- Performance evaluation and regression testing.

\- Persistent operational knowledge.

\- Controlled plugin installation and permission management.

Deliverable: An extensible agent that can improve its workflows without silently changing its own security boundaries.



PHASE 09

Final integration

Production hardening \& end-to-end validation

\- Full integration testing.

\- Memory consistency across devices.

\- Local-to-cloud task handoff.

\- Security and permission audits.

\- Backup and disaster recovery.

\- Authentication and encryption verification.

\- Failure recovery and observability.

\- Performance and cost benchmarks.

\- End-to-end acceptance tests.

\- Documentation and deployment.

Deliverable: A production-ready personal autonomous agent.

