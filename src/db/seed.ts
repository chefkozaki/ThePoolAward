import { ensureSchema } from "./ensure-schema";
import { db } from "./index";
import { categories, nominees, users, votes } from "./schema";
import { count } from "drizzle-orm";

function makeAvatarSvg(initials: string, accent: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="720" viewBox="0 0 600 720">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#04070D"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="35%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="600" height="720" fill="url(#g)"/>
    <rect width="600" height="720" fill="url(#glow)"/>
    <circle cx="300" cy="310" r="115" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
    <text x="300" y="335" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="96" font-weight="800" fill="#F8FAFC" letter-spacing="4">${initials}</text>
    <text x="300" y="590" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" fill="${accent}" letter-spacing="6">INTERPOOL</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function seed() {
  await ensureSchema();

  const existingCats = await db.select({ total: count() }).from(categories);
  if ((existingCats[0]?.total ?? 0) > 0) {
    console.log("Database already contains categories. Skipping seed.");
    return;
  }

  const now = Date.now();

  const sampleCategories = [
    {
      id: "cat-mvp",
      name: "Nhân vật của Năm (INTERPOOL MVP)",
      slug: "nhan-vat-cua-nam",
      description:
        "Tôn vinh thành viên có sức ảnh hưởng tích cực nhất, hoạt động bền bỉ và truyền cảm hứng cho toàn cộng đồng INTERPOOL suốt năm qua.",
      groupName: "Hạng mục Chính",
      coverImage: makeAvatarSvg("MVP", "#38BDF8", "#0B1E36"),
      displayOrder: 1,
      status: "PUBLISHED" as const,
      winnerNomineeId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "cat-moderator",
      name: "Người Gác Đền Tận Tâm",
      slug: "nguoi-gac-den-tan-tam",
      description:
        "Vinh danh Admin/Mod luôn thầm lặng giữ lửa, hỗ trợ thành viên và điều phối các sự kiện lớn nhỏ của server.",
      groupName: "Hạng mục Chính",
      coverImage: makeAvatarSvg("MOD", "#0EA5E9", "#081A2E"),
      displayOrder: 2,
      status: "PUBLISHED" as const,
      winnerNomineeId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "cat-rookie",
      name: "Tân Binh Triển Vọng",
      slug: "tan-binh-trien-vong",
      description:
        "Dành cho thành viên gia nhập INTERPOOL trong năm qua nhưng đã nhanh chóng hòa nhập và tạo dấu ấn riêng biệt.",
      groupName: "Cộng đồng",
      coverImage: makeAvatarSvg("NEW", "#22D3EE", "#071E2E"),
      displayOrder: 3,
      status: "PUBLISHED" as const,
      winnerNomineeId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "cat-content",
      name: "Sáng Tạo Nội Dung Xuất Sắc",
      slug: "sang-tao-noi-dung",
      description:
        "Những bài viết, video, meme hoặc tác phẩm nghệ thuật chất lượng cao khiến cả cộng đồng INTERPOOL bàn tán xôn xao.",
      groupName: "Cộng đồng",
      coverImage: makeAvatarSvg("ART", "#38BDF8", "#0A1B33"),
      displayOrder: 4,
      status: "PUBLISHED" as const,
      winnerNomineeId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "cat-voice",
      name: "Vua Phá Đảo Voice Chat",
      slug: "vua-pha-dao-voice-chat",
      description:
        "Gương mặt quen thuộc mỗi đêm trong các phòng voice, luôn mang lại năng lượng bùng nổ và tiếng cười sảng khoái.",
      groupName: "Khoảnh khắc",
      coverImage: makeAvatarSvg("MIC", "#0284C7", "#071426"),
      displayOrder: 5,
      status: "PUBLISHED" as const,
      winnerNomineeId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "cat-moment",
      name: "Khoảnh Khắc Đáng Nhớ Nhất",
      slug: "khoanh-khac-dang-nho",
      description:
        "Sự kiện, drama hài hước hoặc màn comeback đỉnh cao làm rung chuyển server INTERPOOL trong năm.",
      groupName: "Khoảnh khắc",
      coverImage: makeAvatarSvg("MOM", "#22D3EE", "#0B192E"),
      displayOrder: 6,
      status: "PUBLISHED" as const,
      winnerNomineeId: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  await db.insert(categories).values(sampleCategories);

  const sampleNominees = [
    // Category 1: MVP
    {
      id: "nom-mvp-1",
      categoryId: "cat-mvp",
      name: "Nguyễn Minh Hải",
      subtitle: "Leader Tổ chức Sự kiện",
      description:
        "Người khởi xướng hơn 12 giải đấu nội bộ và buổi offline cuối năm cho cộng đồng.",
      imageUrl: makeAvatarSvg("MH", "#38BDF8", "#0C213D"),
      discordUsername: "interpool_star",
      externalUrl: null,
      displayOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-mvp-2",
      categoryId: "cat-mvp",
      name: "Trần Bảo Anh",
      subtitle: "Cộng tác viên Nội dung",
      description:
        "Luôn có mặt hỗ trợ thành viên mới và đóng góp hàng trăm bài chia sẻ giá trị.",
      imageUrl: makeAvatarSvg("BA", "#0EA5E9", "#081C33"),
      discordUsername: "demo_voter",
      externalUrl: null,
      displayOrder: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-mvp-3",
      categoryId: "cat-mvp",
      name: "Lê Hoàng Nam",
      subtitle: "Thành viên Kỳ cựu",
      description:
        "Nhân tố kết nối các nhóm chơi game và duy trì không khí sôi nổi mỗi cuối tuần.",
      imageUrl: makeAvatarSvg("HN", "#22D3EE", "#061D2C"),
      discordUsername: "hoangnam_pool",
      externalUrl: null,
      displayOrder: 3,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-mvp-4",
      categoryId: "cat-mvp",
      name: "Phạm Thảo Vy",
      subtitle: "Host Community Night",
      description:
        "Dẫn dắt chuỗi đêm nhạc và talkshow cuối tuần thu hút hàng trăm lượt nghe.",
      imageUrl: makeAvatarSvg("TV", "#38BDF8", "#0D2340"),
      discordUsername: "thaovy_ip",
      externalUrl: null,
      displayOrder: 4,
      createdAt: now,
      updatedAt: now,
    },

    // Category 2: Moderator
    {
      id: "nom-mod-1",
      categoryId: "cat-moderator",
      name: "Đặng Quốc Khánh",
      subtitle: "Head Moderator",
      description: "Xử lý ticket nhanh gọn và giữ gìn trật tự server 24/7.",
      imageUrl: makeAvatarSvg("QK", "#0EA5E9", "#081A2E"),
      discordUsername: "khanh_mod",
      externalUrl: null,
      displayOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-mod-2",
      categoryId: "cat-moderator",
      name: "Vũ Nhật Linh",
      subtitle: "Bot & Tech Admin",
      description:
        "Xây dựng và vận hành hệ thống bot mini-game, thông báo sự kiện tự động.",
      imageUrl: makeAvatarSvg("NL", "#38BDF8", "#0B1E36"),
      discordUsername: "nhatlinh_dev",
      externalUrl: null,
      displayOrder: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-mod-3",
      categoryId: "cat-moderator",
      name: "Bùi Đức Huy",
      subtitle: "Event Moderator",
      description:
        "Điều phối luật chơi công bằng trong mọi giải đấu cộng đồng.",
      imageUrl: makeAvatarSvg("DH", "#22D3EE", "#071E2E"),
      discordUsername: "duchuy_mod",
      externalUrl: null,
      displayOrder: 3,
      createdAt: now,
      updatedAt: now,
    },

    // Category 3: Rookie
    {
      id: "nom-rookie-1",
      categoryId: "cat-rookie",
      name: "Hoàng Gia Huy",
      subtitle: "Gia nhập 04/2026",
      description: "Top 1 bảng xếp hạng đóng góp tương tác chỉ sau 3 tháng.",
      imageUrl: makeAvatarSvg("GH", "#22D3EE", "#071E2E"),
      discordUsername: "giahuy_new",
      externalUrl: null,
      displayOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-rookie-2",
      categoryId: "cat-rookie",
      name: "Ngô Phương Uyên",
      subtitle: "Gia nhập 06/2026",
      description: "Mang đến bộ sticker INTERPOOL được dùng nhiều nhất năm.",
      imageUrl: makeAvatarSvg("PU", "#38BDF8", "#0B1E36"),
      discordUsername: "phuonguyen",
      externalUrl: null,
      displayOrder: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-rookie-3",
      categoryId: "cat-rookie",
      name: "Trịnh Tuấn Kiệt",
      subtitle: "Gia nhập 08/2026",
      description: "Chiến thần giải đố và luôn khuấy động kênh chat tổng.",
      imageUrl: makeAvatarSvg("TK", "#0EA5E9", "#081A2E"),
      discordUsername: "tuankiet99",
      externalUrl: null,
      displayOrder: 3,
      createdAt: now,
      updatedAt: now,
    },

    // Category 4: Content
    {
      id: "nom-content-1",
      categoryId: "cat-content",
      name: "Chuỗi Recap Tháng INTERPOOL",
      subtitle: "Thực hiện bởi Team Media",
      description:
        "Tạp chí ảnh và video tổng hợp những pha highlight đỉnh cao mỗi tháng.",
      imageUrl: makeAvatarSvg("RC", "#38BDF8", "#0B1E36"),
      discordUsername: "media_lead",
      externalUrl: null,
      displayOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-content-2",
      categoryId: "cat-content",
      name: "Bộ Meme 'Đêm Khuya Trong Pool'",
      subtitle: "Tác giả: Lâm Chí Vỹ",
      description: "Series meme viral đạt hơn 500 lượt reaction trong server.",
      imageUrl: makeAvatarSvg("MM", "#22D3EE", "#071E2E"),
      discordUsername: "chivy_meme",
      externalUrl: null,
      displayOrder: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-content-3",
      categoryId: "cat-content",
      name: "Cẩm nang Tân Thủ INTERPOOL",
      subtitle: "Tác giả: Phan Thanh Tùng",
      description: "Hướng dẫn chi tiết giúp người mới làm quen chỉ trong 5 phút.",
      imageUrl: makeAvatarSvg("CN", "#0EA5E9", "#081A2E"),
      discordUsername: "thanhtung_ip",
      externalUrl: null,
      displayOrder: 3,
      createdAt: now,
      updatedAt: now,
    },

    // Category 5: Voice Chat
    {
      id: "nom-voice-1",
      categoryId: "cat-voice",
      name: "Đỗ Quang Minh",
      subtitle: "Chủ xị phòng Đêm Muộn",
      description: "On-mic đều đặn 5 tối/tuần với những câu chuyện bất tận.",
      imageUrl: makeAvatarSvg("QM", "#0284C7", "#071426"),
      discordUsername: "quangminh_vc",
      externalUrl: null,
      displayOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-voice-2",
      categoryId: "cat-voice",
      name: "Lý Mỹ Duyên",
      subtitle: "Giọng ca Vàng INTERPOOL",
      description: "Những màn acoustic ngẫu hứng giữ chân cả phòng voice.",
      imageUrl: makeAvatarSvg("MD", "#38BDF8", "#0B1E36"),
      discordUsername: "myduyen_sing",
      externalUrl: null,
      displayOrder: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-voice-3",
      categoryId: "cat-voice",
      name: "Hà Anh Tuấn (Fake)",
      subtitle: "DJ Phòng Chill",
      description: "Chuyên gia chọn playlist khiến không ai muốn rời kênh.",
      imageUrl: makeAvatarSvg("DJ", "#22D3EE", "#071E2E"),
      discordUsername: "dj_interpool",
      externalUrl: null,
      displayOrder: 3,
      createdAt: now,
      updatedAt: now,
    },

    // Category 6: Moment
    {
      id: "nom-moment-1",
      categoryId: "cat-moment",
      name: "Cú lội ngược dòng Chung kết Giải Mùa Thu",
      subtitle: "Tháng 10/2026",
      description:
        "Trận đấu kéo dài tới phút chót với hơn 80 thành viên cùng xem livestream.",
      imageUrl: makeAvatarSvg("CK", "#22D3EE", "#0B192E"),
      discordUsername: null,
      externalUrl: null,
      displayOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-moment-2",
      categoryId: "cat-moment",
      name: "Đêm Sinh Nhật INTERPOOL Tròn Tuổi Mới",
      subtitle: "Tháng 07/2026",
      description:
        "Sự kiện quy tụ kỷ lục thành viên online cùng lúc và minigame xuyên đêm.",
      imageUrl: makeAvatarSvg("BD", "#38BDF8", "#0B1E36"),
      discordUsername: null,
      externalUrl: null,
      displayOrder: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "nom-moment-3",
      categoryId: "cat-moment",
      name: "Màn 'Bấm Nhầm Nút Ping Everyone' Huyền Thoại",
      subtitle: "Tháng 03/2026",
      description:
        "Khoảnh khắc hài hước đi vào lịch sử khi cả server thức dậy lúc 2 giờ sáng.",
      imageUrl: makeAvatarSvg("GG", "#0EA5E9", "#081A2E"),
      discordUsername: null,
      externalUrl: null,
      displayOrder: 3,
      createdAt: now,
      updatedAt: now,
    },
  ];

  await db.insert(nominees).values(sampleNominees);

  // Seed a few sample voter records & votes so Admin Statistics looks rich immediately
  const sampleUsers = [
    {
      id: "seed-user-1",
      discordId: "100000000000000001",
      discordUsername: "alpha_member",
      discordDisplayName: "Alpha Member",
      avatarUrl: null,
      role: "VOTER" as const,
      createdAt: now - 3 * 24 * 60 * 60 * 1000,
      updatedAt: now - 3 * 24 * 60 * 60 * 1000,
    },
    {
      id: "seed-user-2",
      discordId: "100000000000000002",
      discordUsername: "beta_pooler",
      discordDisplayName: "Beta Pooler",
      avatarUrl: null,
      role: "VOTER" as const,
      createdAt: now - 2 * 24 * 60 * 60 * 1000,
      updatedAt: now - 2 * 24 * 60 * 60 * 1000,
    },
    {
      id: "seed-user-3",
      discordId: "100000000000000003",
      discordUsername: "gamma_wave",
      discordDisplayName: "Gamma Wave",
      avatarUrl: null,
      role: "VOTER" as const,
      createdAt: now - 1 * 24 * 60 * 60 * 1000,
      updatedAt: now - 1 * 24 * 60 * 60 * 1000,
    },
  ];

  await db.insert(users).values(sampleUsers);

  const dayMs = 24 * 60 * 60 * 1000;
  const sampleVotes = [
    {
      id: "seed-vote-1",
      userId: "seed-user-1",
      categoryId: "cat-mvp",
      nomineeId: "nom-mvp-1",
      createdAt: now - 3 * dayMs,
      updatedAt: now - 3 * dayMs,
    },
    {
      id: "seed-vote-2",
      userId: "seed-user-2",
      categoryId: "cat-mvp",
      nomineeId: "nom-mvp-1",
      createdAt: now - 2 * dayMs,
      updatedAt: now - 2 * dayMs,
    },
    {
      id: "seed-vote-3",
      userId: "seed-user-3",
      categoryId: "cat-mvp",
      nomineeId: "nom-mvp-3",
      createdAt: now - 1 * dayMs,
      updatedAt: now - 1 * dayMs,
    },
    {
      id: "seed-vote-4",
      userId: "seed-user-1",
      categoryId: "cat-moderator",
      nomineeId: "nom-mod-2",
      createdAt: now - 3 * dayMs,
      updatedAt: now - 3 * dayMs,
    },
    {
      id: "seed-vote-5",
      userId: "seed-user-2",
      categoryId: "cat-moderator",
      nomineeId: "nom-mod-1",
      createdAt: now - 2 * dayMs,
      updatedAt: now - 2 * dayMs,
    },
    {
      id: "seed-vote-6",
      userId: "seed-user-1",
      categoryId: "cat-moment",
      nomineeId: "nom-moment-1",
      createdAt: now - 2 * dayMs,
      updatedAt: now - 2 * dayMs,
    },
    {
      id: "seed-vote-7",
      userId: "seed-user-3",
      categoryId: "cat-moment",
      nomineeId: "nom-moment-3",
      createdAt: now - 1 * dayMs,
      updatedAt: now - 1 * dayMs,
    },
  ];

  await db.insert(votes).values(sampleVotes);
  console.log("Seeded The Pool Award (INTERPOOL) sample data successfully.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  });
