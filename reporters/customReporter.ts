import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';

/*
  Console + CI summary reporter (the counterpart of the company framework's custom-reporter.ts).
  Prints a per-file table, a grand total, the success rate and a list of failures at the end of every run.
  On GitHub Actions it also writes the same summary, as markdown, to the job's summary page ($GITHUB_STEP_SUMMARY).

  Only the LAST attempt of each test is counted, so retries do not inflate the numbers:
    flaky       = failed first, passed on a retry (counts as passed, but is called out)
    knownDefect = test.fail() test that failed as expected (not counted as a failure)
*/

type Status = 'passed' | 'flaky' | 'failed' | 'timedOut' | 'skipped' | 'knownDefect';

interface TestRecord {
	file: string;
	title: string;
	status: Status;
	duration: number;
	error: string;
}

interface FileStats {
	file: string;
	total: number;
	passed: number;
	flaky: number;
	failed: number;
	skipped: number;
	knownDefects: number;
	duration: number;
}

const COLORS = { green: '\x1b[32m', red: '\x1b[31m', yellow: '\x1b[33m', gray: '\x1b[90m' } as const;
type Color = keyof typeof COLORS;

class CustomReporter implements Reporter {
	private records = new Map<string, TestRecord>();
	private workers = 0;
	private readonly useColor = !process.env.NO_COLOR;

	onBegin(config: FullConfig, suite: Suite): void {
		this.workers = config.workers;
		console.log(`\n🚀 Running ${suite.allTests().length} test(s) on ${config.workers} worker(s), environment: ${this.environmentName()}`);
	}

	onTestEnd(test: TestCase, result: TestResult): void {
		this.records.set(test.id, {
			file: path.basename(test.location.file),
			title: test.title,
			status: this.statusOf(test, result),
			duration: result.duration,
			error: this.firstErrorLine(result),
		});
	}

	onEnd(result: FullResult): void {
		const records = [...this.records.values()];
		const files = this.groupByFile(records);

		this.printFileTable(files);
		this.printSummary(records, files, result);
		this.printProblems(records);
		this.writeGithubSummary(records, files, result);
	}

	/* ---------- classification ---------- */

	private statusOf(test: TestCase, result: TestResult): Status {
		const outcome = test.outcome();
		const ranAndFailed = result.status === 'failed' || result.status === 'timedOut';

		if (result.status === 'skipped' || result.status === 'interrupted') return 'skipped';
		if (outcome === 'expected' && ranAndFailed) return 'knownDefect';
		// test.fail() that passes means the defect is fixed, so it is reported as a failure
		if (outcome === 'unexpected' && result.status === 'passed') return 'failed';
		if (result.status === 'passed') return result.retry > 0 ? 'flaky' : 'passed';
		return result.status === 'timedOut' ? 'timedOut' : 'failed';
	}

	/* First lines of the message (e.g. "expect(locator).toHaveText failed | Locator: ... | Expected: ... | Received: ...") */
	private firstErrorLine(result: TestResult): string {
		const message = result.error?.message ?? result.errors[0]?.message ?? '';
		return stripVTControlCharacters(message)
			.split('\n')
			.map(line => line.trim())
			.filter(Boolean)
			.slice(0, 4)
			.join(' | ');
	}

	private groupByFile(records: TestRecord[]): FileStats[] {
		const groups = new Map<string, FileStats>();

		for (const record of records) {
			const stats = groups.get(record.file) ?? { file: record.file, total: 0, passed: 0, flaky: 0, failed: 0, skipped: 0, knownDefects: 0, duration: 0 };
			stats.total++;
			stats.duration += record.duration;

			if (record.status === 'passed') stats.passed++;
			else if (record.status === 'flaky') stats.flaky++;
			else if (record.status === 'skipped') stats.skipped++;
			else if (record.status === 'knownDefect') stats.knownDefects++;
			else stats.failed++; // failed + timedOut

			groups.set(record.file, stats);
		}
		return [...groups.values()].sort((a, b) => a.file.localeCompare(b.file));
	}

	/* ---------- console output ---------- */

	private printFileTable(files: FileStats[]): void {
		const headers = ['File', 'Total', 'Passed', 'Flaky', 'Failed', 'Skipped', 'Duration'];
		const rows = files.map(f => [f.file, f.total, f.passed, f.flaky, f.failed, f.skipped, this.formatDuration(f.duration)].map(String));
		const widths = headers.map((header, col) => Math.max(header.length, ...rows.map(row => row[col].length)));
		const line = (cells: string[]) => cells.map((cell, col) => (col === 0 ? cell.padEnd(widths[col]) : cell.padStart(widths[col]))).join('  │  ');

		console.log('\n' + line(headers));
		console.log(widths.map(width => '─'.repeat(width)).join('──┼──'));
		rows.forEach((row, index) => {
			const file = files[index];
			const color: Color = file.failed > 0 ? 'red' : file.flaky > 0 ? 'yellow' : 'green';
			console.log(this.paint(line(row), color));
		});
	}

	private printSummary(records: TestRecord[], files: FileStats[], result: FullResult): void {
		const count = (...statuses: Status[]) => records.filter(r => statuses.includes(r.status)).length;
		const passed = count('passed', 'flaky');
		const flaky = count('flaky');
		const failed = count('failed', 'timedOut');
		const skipped = count('skipped');
		const known = count('knownDefect');
		const rated = records.length - known - skipped;
		const successRate = rated > 0 ? Math.round((passed / rated) * 100) : 0;
		const rateColor: Color = successRate >= 80 ? 'green' : successRate >= 50 ? 'yellow' : 'red';
		const problemFiles = files.filter(f => f.failed > 0).length;

		console.log('\n' + '═'.repeat(70));
		console.log(`  📊 Success rate : ${this.paint(`${successRate}%`, rateColor)}`);
		console.log(`  ✅ Passed       : ${this.paint(String(passed), 'green')} / ${records.length}${flaky ? `  (${this.paint(`${flaky} flaky`, 'yellow')}, passed on retry)` : ''}`);
		console.log(`  ❌ Failed       : ${this.paint(String(failed), failed ? 'red' : 'green')} / ${records.length}`);
		console.log(`  ⏭️  Skipped      : ${skipped}`);
		console.log(`  ⚠️  Known defect : ${known}  (test.fail, not counted as failures)`);
		console.log(`  📁 Files        : ${files.length - problemFiles} clean, ${problemFiles} with failures`);
		console.log(`  ⏱️  Duration     : ${this.formatDuration(result.duration)} on ${this.workers} worker(s)`);
		console.log(`  🌍 Environment  : ${this.environmentName()}`);
		console.log('═'.repeat(70));
		console.log(failed === 0
			? this.paint('  🎉 ALL TESTS PASSED', 'green')
			: this.paint(`  🚨 ${failed} TEST(S) NEED ATTENTION`, 'red'));
	}

	private printProblems(records: TestRecord[]): void {
		const failures = records.filter(r => r.status === 'failed' || r.status === 'timedOut');
		const flaky = records.filter(r => r.status === 'flaky');

		if (failures.length > 0) {
			console.log(`\n${this.paint('Failures:', 'red')}`);
			failures.forEach((r, i) => {
				console.log(`${String(i + 1).padStart(3)}. ${this.paint(r.status === 'timedOut' ? 'TIMEOUT' : 'FAILED', 'red')} ${r.file} › ${r.title}`);
				if (r.error) console.log(`       ${this.paint(this.truncate(r.error, 140), 'red')}`);
			});
		}
		if (flaky.length > 0) {
			console.log(`\n${this.paint('Flaky (failed first, passed on retry):', 'yellow')}`);
			flaky.forEach((r, i) => console.log(`${String(i + 1).padStart(3)}. ${r.file} › ${r.title}`));
		}
		console.log('');
	}

	/* ---------- GitHub Actions job summary ---------- */

	private writeGithubSummary(records: TestRecord[], files: FileStats[], result: FullResult): void {
		const summaryFile = process.env.GITHUB_STEP_SUMMARY;
		if (!summaryFile) return;

		const count = (...statuses: Status[]) => records.filter(r => statuses.includes(r.status)).length;
		const failed = count('failed', 'timedOut');
		const md = (text: string) => text.replace(/\|/g, '\\|');
		const icon = (f: FileStats) => (f.failed > 0 ? '❌' : f.flaky > 0 ? '⚠️' : '✅');

		const lines: string[] = [
			`### ${failed === 0 ? '✅ All tests passed' : `❌ ${failed} test(s) failed`}`,
			'',
			'| Passed | Flaky | Failed | Skipped | Known defect | Duration |',
			'|---:|---:|---:|---:|---:|---:|',
			`| ${count('passed', 'flaky')} | ${count('flaky')} | ${failed} | ${count('skipped')} | ${count('knownDefect')} | ${this.formatDuration(result.duration)} |`,
			'',
			'| File | Total | Passed | Flaky | Failed | Skipped |',
			'|---|---:|---:|---:|---:|---:|',
			...files.map(f => `| ${icon(f)} ${md(f.file)} | ${f.total} | ${f.passed} | ${f.flaky} | ${f.failed} | ${f.skipped} |`),
		];

		const failures = records.filter(r => r.status === 'failed' || r.status === 'timedOut');
		if (failures.length > 0) {
			lines.push('', '#### Failures', '', ...failures.map(r => `- **${md(r.file)} › ${md(r.title)}**: \`${md(this.truncate(r.error, 160)) || 'no message'}\``));
			lines.push('', 'Open the published reports site (last job of the run) for the HTML report and a trace viewer link per failure.');
		}

		fs.appendFileSync(summaryFile, lines.join('\n') + '\n\n');
	}

	/* ---------- helpers ---------- */

	private environmentName(): string {
		return process.env.TEST_ENVIRONMENT ?? (process.env.CI ? 'ci' : 'local');
	}

	private paint(text: string, color: Color): string {
		return this.useColor ? `${COLORS[color]}${text}\x1b[0m` : text;
	}

	private truncate(text: string, max: number): string {
		return text.length <= max ? text : `${text.slice(0, max - 3)}...`;
	}

	private formatDuration(ms: number): string {
		if (ms < 1000) return `${Math.round(ms)}ms`;
		if (ms < 60_000) return `${Math.round(ms / 1000)}s`;
		const minutes = Math.floor(ms / 60_000);
		const seconds = Math.floor((ms % 60_000) / 1000);
		return minutes < 60 ? `${minutes}m ${seconds}s` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
	}
}

export default CustomReporter;
