export type EmbeddingService = {
  providerName: string;
  dimensions: number;
  embedText(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
};
