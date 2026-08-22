import Papa from 'papaparse';
import { detectDelimiter, detectHasHeader } from '../utils/delimiterDetector';

interface ParseRequest {
  type: 'parse';
  text: string;
  delimiter?: string;
  hasHeader?: boolean;
}

interface ParseResponse {
  type: 'parse-result';
  data: string[][];
  detectedDelimiter: string;
  detectedHasHeader: boolean;
}

interface ErrorResponse {
  type: 'error';
  message: string;
}

self.onmessage = (e: MessageEvent<ParseRequest>) => {
  const { text, delimiter, hasHeader } = e.data;

  try {
    const detectedDelimiter = delimiter || detectDelimiter(text);

    const result = Papa.parse<string[]>(text, {
      delimiter: detectedDelimiter,
      header: false,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });

    if (result.errors.length > 0 && result.data.length === 0) {
      self.postMessage({
        type: 'error',
        message: result.errors.map(e => e.message).join('; '),
      } as ErrorResponse);
      return;
    }

    const data = result.data as string[][];
    const detectedHasHeader = hasHeader !== undefined ? hasHeader : detectHasHeader(data);

    self.postMessage({
      type: 'parse-result',
      data,
      detectedDelimiter,
      detectedHasHeader,
    } as ParseResponse);
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : 'Unknown parsing error',
    } as ErrorResponse);
  }
};
