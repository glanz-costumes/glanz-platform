type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

interface LogContext {
  [key: string]: any;
}

class Logger {
  private isProduction = process.env.NODE_ENV === 'production';

  private formatMessage(level: LogLevel, message: string, context?: LogContext) {
    const timestamp = new Date().toISOString();
    return {
      timestamp,
      level,
      message,
      ...context,
    };
  }

  info(message: string, context?: LogContext) {
    const formatted = this.formatMessage('INFO', message, context);
    if (this.isProduction) {
      console.info(JSON.stringify(formatted));
    } else {
      console.info(`[INFO] ${message}`, context || '');
    }
  }

  warn(message: string, context?: LogContext) {
    const formatted = this.formatMessage('WARN', message, context);
    if (this.isProduction) {
      console.warn(JSON.stringify(formatted));
    } else {
      console.warn(`[WARN] ${message}`, context || '');
    }
  }

  error(message: string, context?: LogContext | Error) {
    let errorContext = context;
    if (context instanceof Error) {
      errorContext = {
        name: context.name,
        message: context.message,
        stack: context.stack,
      };
    }

    const formatted = this.formatMessage('ERROR', message, errorContext);
    if (this.isProduction) {
      console.error(JSON.stringify(formatted));
    } else {
      console.error(`[ERROR] ${message}`, errorContext || '');
    }
  }

  debug(message: string, context?: LogContext) {
    if (this.isProduction) return;
    const formatted = this.formatMessage('DEBUG', message, context);
    console.debug(`[DEBUG] ${message}`, context || '');
  }
}

export const logger = new Logger();
