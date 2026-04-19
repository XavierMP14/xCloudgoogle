/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Campaign {
  id: string;
  title: string;
  subject: string;
  previewText: string;
  body: string;
  ctaText: string;
  imageUrl?: string;
  createdAt: number;
}

export type ImageSize = "1K" | "2K" | "4K";

export interface ChatMessage {
  role: "user" | "model";
  text: string;
}
