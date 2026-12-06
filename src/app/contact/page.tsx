import type { Metadata } from "next";
import LegalShell from "@/components/LegalShell";
import { SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "문의하기 — 리뷰킷",
  description: "리뷰킷 서비스 이용, 결제, 환불, 개인정보 관련 문의처를 안내합니다.",
};

export default function ContactPage() {
  return (
    <LegalShell
      title="문의하기"
      updated="2026년 12월 6일"
      intro="리뷰킷은 네이버 스마트스토어·쿠팡 셀러가 상품 리뷰를 붙여넣으면 긍정 소구점, 불만·방어 논리, 상세페이지 카피 3종을 만들어 주는 웹 서비스입니다. 아래 채널로 문의해 주세요."
      sections={[
        {
          h: "고객 문의",
          body: [
            `서비스 이용, 기능, 오류 관련 문의: ${SUPPORT_EMAIL}`,
            "메일에 사용 중인 브라우저와 문제 상황을 함께 적어 주시면 더 빠르게 도와드릴 수 있습니다.",
          ],
        },
        {
          h: "결제·구독 문의",
          body: [
            "결제는 Paddle.com Market Ltd.가 판매자(Merchant of Record)로서 처리합니다. 영수증과 구독 관리 링크는 결제 시 Paddle이 보내는 메일에 포함되어 있습니다.",
            "영수증의 구독 관리 링크에서 카드 변경·해지가 가능하며, Paddle 고객 지원(https://paddle.net)으로도 문의할 수 있습니다.",
          ],
        },
        {
          h: "환불 요청",
          body: [
            `결제일로부터 7일 이내 Pro 기능을 사용하지 않은 경우 전액 환불됩니다. ${SUPPORT_EMAIL} 로 제목에 '환불 요청'을 적고 결제 이메일·주문번호를 보내 주세요.`,
            "자세한 조건과 처리 기간은 환불 정책(/refund) 페이지를 확인해 주세요.",
          ],
        },
        {
          h: "응답 시간",
          body: [
            "문의는 영업일 기준 3일 이내에 답변드립니다. 주말·공휴일에 접수된 문의는 다음 영업일에 처리됩니다.",
          ],
        },
        {
          h: "서비스 운영",
          body: [
            "서비스명: 리뷰킷 (ReviewKit)",
            `문의 메일: ${SUPPORT_EMAIL}`,
            "웹사이트: https://seller-review-copy-saas.vercel.app",
          ],
        },
      ]}
    />
  );
}
