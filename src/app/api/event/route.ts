import { NextResponse } from "next/server";
import { getEventSettings, getVotingWindowStatus } from "@/lib/awards";

export async function GET() {
  try {
    const settings = await getEventSettings();
    const votingStatus = getVotingWindowStatus(settings);
    return NextResponse.json({
      event: {
        ...settings,
        allowVoteChange: Boolean(settings.allowVoteChange),
        showWinners: Boolean(settings.showWinners),
      },
      votingStatus,
    });
  } catch (err) {
    console.error("GET /api/event error:", err);
    return NextResponse.json(
      { error: "Không thể tải thông tin giải thưởng." },
      { status: 500 }
    );
  }
}
