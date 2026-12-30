/**
 * A small logger service.
 *
 * The harness plugins use a named logger so that every line can be traced back
 * to the plugin that produced it.
 */

/** A logger bound to a name. */
export interface Logger {
  info(...args: unknown[]): void
  warn(...args: unknown[]): void
  error(...args: unknown[]): void
  child(name: string): Logger
}

/** Collects log records so tests and the explorer can inspect them. */
export class LogSink {
  /** Every record captured so far. */
  readonly records: { level: 'info' | 'warn' | 'error'; name: string; message: string }[] = []

  /** Record a message. */
  push(level: 'info' | 'warn' | 'error', name: string, message: string): void {
    this.records.push({ level, name, message })
  }
}

/** The default logger service installed on every context. */
export class LoggerService {
  /** The shared sink that keeps every emitted record. */
  readonly sink: LogSink

  constructor(sink: LogSink = new LogSink()) {
    this.sink = sink
  }

  /** Write an informational record. */
  info(...args: unknown[]): void {
    this.sink.push('info', 'ctx', args.map((value) => String(value)).join(' '))
  }

  /** Write a warning record. */
  warn(...args: unknown[]): void {
    this.sink.push('warn', 'ctx', args.map((value) => String(value)).join(' '))
  }

  /** Write an error record. */
  error(...args: unknown[]): void {
    this.sink.push('error', 'ctx', args.map((value) => String(value)).join(' '))
  }

  /** Create a logger bound to a plugin name. */
  child(name: string): Logger {
    const sink = this.sink
    return {
      info: (...args: unknown[]) => sink.push('info', name, args.map((value) => String(value)).join(' ')),
      warn: (...args: unknown[]) => sink.push('warn', name, args.map((value) => String(value)).join(' ')),
      error: (...args: unknown[]) => sink.push('error', name, args.map((value) => String(value)).join(' ')),
      child: (childName: string) => this.child(name + ':' + childName),
    }
  }
}
