# CLAUDE.md - AI Assistant Guide for WHAT-THE-SIGMA

**Last Updated**: 2025-11-19
**Repository**: naturalwizard/WHAT-THE-SIGMA
**Status**: New Repository - Foundation Stage

---

## Table of Contents
1. [Repository Overview](#repository-overview)
2. [Codebase Structure](#codebase-structure)
3. [Development Workflows](#development-workflows)
4. [Key Conventions](#key-conventions)
5. [AI Assistant Guidelines](#ai-assistant-guidelines)
6. [Common Tasks](#common-tasks)
7. [Maintenance & Updates](#maintenance--updates)

---

## Repository Overview

### Current State
This is a **newly initialized repository** currently in its foundation stage. As of this writing, the repository contains minimal files and is ready for project setup.

### Purpose
**[TO BE DEFINED]** - This section should be updated once the project's purpose is established.

### Technology Stack
**[TO BE DEFINED]** - Update this section as technologies are chosen:
- **Language**: [e.g., Python, JavaScript, Go, Rust, etc.]
- **Framework**: [e.g., React, Django, Express, etc.]
- **Build Tools**: [e.g., npm, pip, cargo, maven, etc.]
- **Testing**: [e.g., Jest, pytest, JUnit, etc.]
- **CI/CD**: [e.g., GitHub Actions, Jenkins, etc.]

---

## Codebase Structure

### Current Directory Layout
```
WHAT-THE-SIGMA/
├── .git/                 # Git repository metadata
├── CLAUDE.md            # This file - AI assistant documentation
└── [TO BE POPULATED]
```

### Expected Structure (Update as project grows)
```
WHAT-THE-SIGMA/
├── src/                 # Source code
├── tests/               # Test files
├── docs/                # Documentation
├── config/              # Configuration files
├── scripts/             # Build/automation scripts
├── .gitignore           # Git ignore patterns
├── README.md            # Project documentation
├── CLAUDE.md            # AI assistant guide (this file)
└── [Language-specific files]
```

### Key Files and Their Purposes
**[TO BE DOCUMENTED]** - Add key files as they are created:
- **Main entry point**: [e.g., main.py, index.js, main.go]
- **Configuration**: [e.g., package.json, requirements.txt, Cargo.toml]
- **Build files**: [e.g., Makefile, build.gradle, webpack.config.js]

---

## Development Workflows

### Git Workflow

#### Branch Strategy
- **Main Branch**: `main` or `master` (to be determined on first commit)
- **Development Branches**: Feature branches should follow the pattern `feature/description`
- **Claude Branches**: AI assistant work uses branches like `claude/claude-md-*`
- **Hotfix Branches**: Use `hotfix/description` for urgent fixes

#### Commit Conventions
Follow conventional commit standards:
```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style changes (formatting, no logic change)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Example**:
```
feat(auth): add user authentication system

Implement JWT-based authentication with refresh tokens.
Includes login, logout, and token refresh endpoints.

Closes #123
```

### Build Process
**[TO BE DEFINED]** - Document build commands once established:
```bash
# Install dependencies
[command]

# Run development server
[command]

# Build for production
[command]
```

### Testing Strategy
**[TO BE DEFINED]** - Document testing approach:
- **Unit Tests**: [framework and location]
- **Integration Tests**: [framework and location]
- **E2E Tests**: [framework and location]
- **Coverage Requirements**: [minimum coverage percentage]

```bash
# Run all tests
[command]

# Run specific test suite
[command]

# Generate coverage report
[command]
```

---

## Key Conventions

### Code Style
**[TO BE DEFINED]** - Document style guidelines as they are established:
- **Indentation**: [spaces/tabs, size]
- **Naming Conventions**:
  - Variables: [camelCase, snake_case, etc.]
  - Functions: [camelCase, snake_case, etc.]
  - Classes: [PascalCase, etc.]
  - Constants: [UPPER_CASE, etc.]
- **File Naming**: [kebab-case, snake_case, PascalCase]
- **Linter**: [ESLint, Pylint, Clippy, etc.]
- **Formatter**: [Prettier, Black, rustfmt, etc.]

### Documentation Standards
- **Inline Comments**: Use for complex logic, not obvious code
- **Function/Method Documentation**: [JSDoc, docstrings, etc.]
- **API Documentation**: [Swagger/OpenAPI, etc.]
- **Changelog**: Keep CHANGELOG.md updated with notable changes

### Security Practices
- **No Credentials in Code**: Use environment variables or secure vaults
- **Dependency Updates**: Regularly update and audit dependencies
- **Input Validation**: Always validate and sanitize user inputs
- **Security Scanning**: [Tools to be defined]

---

## AI Assistant Guidelines

### General Principles
1. **Always Read Before Writing**: Use Read tool before editing files
2. **Preserve Existing Patterns**: Follow established code patterns and conventions
3. **No Unnecessary Files**: Only create files when absolutely necessary
4. **Test Your Changes**: Run tests after making code modifications
5. **Document as You Go**: Update documentation alongside code changes

### Task Planning
For complex tasks, always:
1. Use TodoWrite to create a task breakdown
2. Mark tasks as in_progress when starting
3. Mark tasks as completed immediately upon finishing
4. Update this CLAUDE.md if you discover new conventions or patterns

### Code Modifications
When modifying code:
1. **Understand First**: Read related files to understand context
2. **Follow Conventions**: Match existing style, naming, and structure
3. **Avoid Security Issues**: Check for injection vulnerabilities, XSS, etc.
4. **Preserve Functionality**: Don't break existing features
5. **Update Tests**: Add/modify tests for your changes

### Communication Style
- Be concise and technical
- Avoid emojis unless explicitly requested
- Focus on facts and objective information
- Use code references with `file_path:line_number` format

### Git Operations
- **Development Branch**: `claude/claude-md-mi5g0a686fyfm48f-01CNb4sqHjDAsjQT5CqkPoU9`
- **Always use**: `git push -u origin <branch-name>`
- **Retry on network errors**: Up to 4 times with exponential backoff
- **Never**: Force push, skip hooks, or amend others' commits without explicit permission

### File Operations Priority
Use specialized tools instead of bash commands:
- **Reading**: Use `Read` tool, not `cat`
- **Editing**: Use `Edit` tool, not `sed/awk`
- **Writing**: Use `Write` tool, not `echo >` or heredocs
- **Searching**: Use `Grep` tool, not `grep/rg`
- **Finding Files**: Use `Glob` tool, not `find`

### Exploration Strategy
For open-ended codebase exploration:
- Use `Task` tool with `subagent_type=Explore`
- Specify thoroughness: "quick", "medium", or "very thorough"
- Don't run multiple grep/glob commands manually

---

## Common Tasks

### Setting Up the Project
**[TO BE DEFINED]** - Document setup steps once established:
```bash
# 1. Clone repository
git clone [repository-url]
cd WHAT-THE-SIGMA

# 2. Install dependencies
[command]

# 3. Configure environment
[steps]

# 4. Run initial setup
[command]
```

### Adding a New Feature
1. Create feature branch: `git checkout -b feature/feature-name`
2. Implement feature following conventions
3. Write/update tests
4. Update documentation
5. Run test suite
6. Commit with conventional commit message
7. Push and create PR

### Debugging
**[TO BE DEFINED]** - Add debugging guidelines:
- **Logging**: [how to add logs]
- **Debugging Tools**: [debugger setup]
- **Common Issues**: [known issues and solutions]

### Performance Optimization
**[TO BE DEFINED]** - Add performance guidelines:
- **Profiling**: [tools and commands]
- **Benchmarking**: [how to run benchmarks]
- **Optimization Priorities**: [what to optimize]

---

## Maintenance & Updates

### Updating This Document
This CLAUDE.md should be updated when:
- New conventions or patterns are established
- Technology stack changes or additions occur
- New development workflows are introduced
- Common issues and solutions are discovered
- Project structure significantly changes

### Version History
- **2025-11-19**: Initial creation - Repository foundation stage

### Regular Maintenance Tasks
**[TO BE DEFINED]** - Add recurring maintenance tasks:
- [ ] Dependency updates
- [ ] Security audits
- [ ] Documentation reviews
- [ ] Performance audits
- [ ] Test coverage reviews

---

## Project-Specific Notes

### Architecture Decisions
**[TO BE DOCUMENTED]** - Record important architectural decisions:
- Why certain technologies were chosen
- Design patterns being used
- Trade-offs and constraints

### Known Issues
**[TO BE DOCUMENTED]** - Track known issues:
- [ ] [Issue description]

### Future Enhancements
**[TO BE DOCUMENTED]** - Planned improvements:
- [ ] [Enhancement description]

---

## Quick Reference

### Essential Commands
```bash
# [TO BE POPULATED with project-specific commands]
```

### Useful File Locations
- **Configuration**: [path]
- **Main Logic**: [path]
- **Tests**: [path]
- **Documentation**: [path]

### Emergency Contacts / Resources
- **Repository Owner**: naturalwizard
- **Documentation**: [link when available]
- **Issue Tracker**: [link when available]

---

## For AI Assistants: How to Use This Document

1. **First Task**: Always read this CLAUDE.md before starting work
2. **Reference Often**: Consult this for conventions and workflows
3. **Keep Updated**: If you discover new patterns, update this document
4. **Follow Guidelines**: Adhere to the conventions documented here
5. **Ask When Unclear**: If conventions conflict or are unclear, ask the user

**Remember**: This document is a living guide. As the project evolves, keep this updated so future AI assistants have accurate, helpful information.

---

*This document was created by Claude Code AI Assistant on 2025-11-19*
