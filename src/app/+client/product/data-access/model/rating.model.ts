export interface Rating {
  id: string;
  customerAvatarUrl: string;
  customerName: string;
  star: number;
  comment: string;
  likeCount: number;
  attachedImageUrls: string[];
  isLiked: boolean;
  createDate: string;
  shopReply: string | null;
  replyDate: string | null;
}

export interface RatingResponse {
  code: number;
  message: string;
  result: Rating[];
  status: number;
}
