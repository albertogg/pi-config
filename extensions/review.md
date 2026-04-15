# review extension

Adds an OpenCode-style `/review` slash command for Pi.

## What it does

`/review` collects git or GitHub review context first, then queues a normal Pi turn with a focused review prompt.

The prompt asks Pi to prioritize:

- correctness bugs and regressions
- security issues
- reliability or data-loss risks
- meaningful performance problems
- risky missing tests

It explicitly avoids style-only nitpicks unless they point to a real defect.

## Supported inputs

### 1. No args

```text
/review
```

Reviews all uncommitted local changes.

Collected context:

- `git status --short`
- `git diff`
- `git diff --cached`
- untracked file paths

### 2. Commit hash

```text
/review 1a2b3c4
```

Reviews a specific commit.

Collected context:

- `git show --stat=200,200 <commit>`

### 3. Branch name

```text
/review main
```

Reviews the diff between the given branch and `HEAD`.

Collected context:

- `git diff --stat=200,200 main...HEAD`
- `git diff main...HEAD`

### 4. PR number or URL

```text
/review 123
/review https://github.com/owner/repo/pull/123
```

Reviews a GitHub pull request.

Collected context:

- `gh pr view <pr>`
- `gh pr diff <pr>`

## Notes

- Must be run inside a git repo.
- PR mode requires `gh` to be installed and authenticated.
- Large captured diffs are truncated before being sent to Pi.
- Pi may still use read-only tools to inspect nearby code or untracked files.
