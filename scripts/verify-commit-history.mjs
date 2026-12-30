#!/usr/bin/env node
/**
 * Audit the commit history of the repository.
 *
 * Every commit has to carry the repository author identity and a conventional
 * commit subject. The check runs in continuous integration so the rule cannot
 * drift.
 */

import { execFileSync } from 'node:child_process'

const EXPECTED_NAME = 'OumaCavin'
const EXPECTED_EMAIL = 'cavin.otieno012@gmail.com'
const SUBJECT_PATTERN = /^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([^()\r\n]+\))?!?: .+$/

/** Read the commit history in a machine readable form. */
function readHistory() {
  const format = ['%H', '%an', '%ae', '%cn', '%ce', '%s'].join('%x00')
  const output = execFileSync('git', ['log', '--format=' + format], { encoding: 'utf8' })
  return output
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const [hash, authorName, authorEmail, committerName, committerEmail, subject] = line.split('\x00')
      return { hash, authorName, authorEmail, committerName, committerEmail, subject }
    })
}

/** Run the audit. */
function main() {
  const commits = readHistory()
  const problems = []

  for (const commit of commits) {
    const short = commit.hash.slice(0, 8)
    if (commit.authorName !== EXPECTED_NAME) {
      problems.push(short + ': the author name is "' + commit.authorName + '"')
    }
    if (commit.authorEmail !== EXPECTED_EMAIL) {
      problems.push(short + ': the author email is "' + commit.authorEmail + '"')
    }
    if (commit.committerName !== EXPECTED_NAME) {
      problems.push(short + ': the committer name is "' + commit.committerName + '"')
    }
    if (commit.committerEmail !== EXPECTED_EMAIL) {
      problems.push(short + ': the committer email is "' + commit.committerEmail + '"')
    }
    if (!SUBJECT_PATTERN.test(commit.subject)) {
      problems.push(short + ': the subject "' + commit.subject + '" is not a conventional commit')
    }
  }

  if (problems.length) {
    console.error('The commit history does not follow the repository contract:')
    for (const problem of problems) console.error('  - ' + problem)
    process.exit(1)
  }

  console.log('The commit history follows the repository contract (' + commits.length + ' commits checked).')
}

main()
