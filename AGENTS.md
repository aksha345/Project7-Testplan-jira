# AGENTS.md

## Project Overview

Testplan generator from Jira - A Next.js application that uses local LLM (Ollama) to generate test cases.

## Build Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint

# Run all tests
npm test

# Run single test file
npm test -- path/to/test.test.ts

# Run single test by name
npm test -- --grep "test name"

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage
```

## Code Style Guidelines

### Language & Framework
- **TypeScript**: Strict mode enabled
- **Framework**: Next.js 14+
- **Styling**: TailwindCSS
- **UI Library**: React 18+

### Imports
- Group imports: React, third-party, then local
- Use absolute imports with `@/` prefix
- Remove unused imports
- Prefer named imports over default exports

### Formatting
- **Indentation**: 2 spaces
- **Line length**: 100 characters max
- **Braces**: Opening brace on same line
- **Semicolons**: Required
- **Quotes**: Single quotes for strings
- **Trailing commas**: Required in multi-line objects/arrays

### Naming Conventions
- **Components**: PascalCase (e.g., `TestCaseGenerator`)
- **Functions**: camelCase (e.g., `generateTestCases`)
- **Variables**: camelCase (e.g., `testData`)
- **Constants**: UPPER_SNAKE_CASE
- **Files**: kebab-case for pages, PascalCase for components
- **Types/Interfaces**: PascalCase with descriptive names

### Code Organization
- `app/` - Next.js app router pages
- `components/` - Reusable React components
- `lib/` - Utility functions and API clients
- `types/` - TypeScript type definitions
- `hooks/` - Custom React hooks
- `tools/` - Python scripts for deterministic operations

### Error Handling
- Use try-catch for async operations
- Provide user-friendly error messages
- Log errors to console in development
- Never expose sensitive information in errors
- Use custom error types for different error categories

### API Integration
- All Ollama API calls through `/api/generate` route
- Handle CORS properly
- Implement request timeout (30s default)
- Validate responses before processing
- Use proper HTTP status codes

### Security
- Sanitize user inputs
- Validate file uploads
- Never expose API keys in client code
- Use environment variables for configuration
- Implement rate limiting for API routes

### Testing
- Use Jest + React Testing Library
- Test component rendering and user interactions
- Mock Ollama API calls in tests
- Maintain minimum 70% coverage
- Use descriptive test names following `should...` pattern
- Follow AAA pattern: Arrange, Act, Assert

### Git Workflow
- Create feature branches for new functionality
- Write descriptive commit messages
- Keep commits focused and atomic
- Review changes before committing
- Exclude node_modules/, .next/, and build artifacts

## Project Structure

This project follows the B.L.A.S.T. methodology:
- **B**lueprint - Planning and discovery
- **L**ink - Service connectivity verification
- **A**rchitect - 3-layer build (SOPs → Logic → Tools)
- **S**tylize - UI/UX refinement
- **T**rigger - Launch and deploy

## Documentation Files

- `BLAST.md` - Project methodology and master plan
- `task_plan.md` - Phases, goals, and checklists
- `findings.md` - Research and discoveries
- `progress.md` - Execution log
- `gemini.md` - Data schemas and behavioral rules

## IDE Setup

### VS Code
- ESLint extension enabled
- Prettier for formatting
- TypeScript strict checking
- TailwindCSS IntelliSense
- Enable "Format on Save"

### Environment Variables

Create `.env.local` for local development:
```
OLLAMA_API_URL=http://localhost:11434
NEXT_PUBLIC_APP_URL=http://localhost:3000
```
