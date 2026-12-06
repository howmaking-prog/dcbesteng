// daechibest Admin과 같은 흐름: 비밀번호 → 큰 편집 창 → 기기 저장 / GitHub 동기화.
(() => {
  const STORE_KEY = "dcbesteng_sync_v1";
  const TOKEN_KEY = "dcbesteng_github_token";
  const ADMIN_PASS_KEY = "dcbesteng_admin_pass";
  const ADMIN_PASS_DEFAULT = "best1369";
  const ADMIN_SESSION_KEY = "dcbesteng_admin_session";
  const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000;
  const REPO_FILE = "data/site.json";
  const REPO_RAW_URL = "https://raw.githubusercontent.com/howmaking-prog/dcbesteng/main/data/site.json";
  const REPO_API_URL = "https://api.github.com/repos/howmaking-prog/dcbesteng/contents/data/site.json";
  const LOGO_FILE_PATH = "img/logo-custom.png";
  const LOGO_API_URL = "https://api.github.com/repos/howmaking-prog/dcbesteng/contents/img/logo-custom.png";
  const BANNER_DIR = "img/banners";
  const BANNER_API_BASE = "https://api.github.com/repos/howmaking-prog/dcbesteng/contents/img/banners";
  const TOKEN_CREATE_URL = "https://github.com/settings/tokens/new?scopes=public_repo&description=dcbesteng";
  // home.css: 모바일 min-height 240~340, PC(≥1024) 380~500. cover 기준 여유를 둔 권장 크기.
  const BANNER_SIZE_HINT = "PC 1920×800 · 모바일 1080×720 (cover 기준, JPG/PNG/WebP)";
  const BANNER_MAX_COUNT = 8;
  const ACCORDION_STATE_KEY = "dcbesteng_admin_accordion_v1";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const deepClone = (value) => JSON.parse(JSON.stringify(value));

  // 사이트 메뉴와 같은 순서로 편집 탭을 둔다. groups는 하위 메뉴다.
  const CONTENT_SECTIONS = [
    {
      id: "home",
      label: "홈",
      groups: [
        {
          id: "home-main",
          label: "홈 화면",
          fields: [
            { type: "banners", label: "히어로 배너", section: "히어로 배너", sectionId: "banners" },
            { path: "home.programsTitle", label: "부서 소개 제목", type: "text", wide: true, section: "부서 소개", sectionId: "programs" },
            { path: "home.programsLead", label: "부서 소개 안내", type: "textarea", wide: true, section: "부서 소개", sectionId: "programs" },
            { path: "programs.elementary", label: "초등부 카드 설명", type: "textarea", wide: true, section: "부서 소개", sectionId: "programs" },
            { path: "programs.middle", label: "중등부 카드 설명", type: "textarea", wide: true, section: "부서 소개", sectionId: "programs" },
            { path: "programs.high", label: "고등부 카드 설명", type: "textarea", wide: true, section: "부서 소개", sectionId: "programs" },
            { path: "home.systemEyebrow", label: "학습 자료 영문 라벨", type: "text", section: "학습 자료", sectionId: "materials" },
            { path: "home.systemTitle", label: "학습 자료 제목", type: "text", wide: true, section: "학습 자료", sectionId: "materials" },
            { path: "home.systemLead", label: "학습 자료 안내", type: "textarea", wide: true, section: "학습 자료", sectionId: "materials" },
            { path: "materials.sentenceTitle", label: "문장암기장 제목", type: "text", section: "학습 자료", sectionId: "materials" },
            { path: "materials.sentence", label: "문장암기장 설명", type: "textarea", wide: true, section: "학습 자료", sectionId: "materials" },
            { path: "materials.blankTitle", label: "빈칸 문장시험 제목", type: "text", section: "학습 자료", sectionId: "materials" },
            { path: "materials.blank", label: "빈칸 문장시험 설명", type: "textarea", wide: true, section: "학습 자료", sectionId: "materials" },
            { path: "materials.analysisTitle", label: "지문 종합 분석 제목", type: "text", section: "학습 자료", sectionId: "materials" },
            { path: "materials.analysis", label: "지문 종합 분석 설명", type: "textarea", wide: true, section: "학습 자료", sectionId: "materials" },
            { path: "materials.vocabTitle", label: "모의고사 단어장 제목", type: "text", section: "학습 자료", sectionId: "materials" },
            { path: "materials.vocab", label: "모의고사 단어장 설명", type: "textarea", wide: true, section: "학습 자료", sectionId: "materials" },
            { path: "materials.reportTitle", label: "누적 성적표 제목", type: "text", section: "학습 자료", sectionId: "materials" },
            { path: "materials.report", label: "누적 성적표 설명", type: "textarea", wide: true, section: "학습 자료", sectionId: "materials" },
            { path: "materials.retryTitle", label: "오답 재시험지 제목", type: "text", section: "학습 자료", sectionId: "materials" },
            { path: "materials.retry", label: "오답 재시험지 설명", type: "textarea", wide: true, section: "학습 자료", sectionId: "materials" },
            { path: "home.noticesTitle", label: "홈 공지사항 제목", type: "text", wide: true, section: "홈 공지·입시정보", sectionId: "home-info" },
            { path: "home.infoEyebrow", label: "입시정보 영문 라벨", type: "text", section: "홈 공지·입시정보", sectionId: "home-info" },
            { path: "home.infoTitle", label: "입시정보 제목", type: "text", wide: true, section: "홈 공지·입시정보", sectionId: "home-info" },
            { path: "home.infoEduTitle", label: "홈 교육정보 제목", type: "text", section: "홈 공지·입시정보", sectionId: "home-info" },
            { path: "home.infoEventTitle", label: "홈 설명회 제목", type: "text", section: "홈 공지·입시정보", sectionId: "home-info" },
            { path: "home.infoLead", label: "입시정보 안내", type: "textarea", wide: true, section: "홈 공지·입시정보", sectionId: "home-info" },
            { path: "notices.news", label: "홈 교육정보 안내", type: "textarea", wide: true, section: "홈 공지·입시정보", sectionId: "home-info" },
            { path: "notices.event", label: "홈 설명회 안내", type: "textarea", wide: true, section: "홈 공지·입시정보", sectionId: "home-info" },
            { path: "home.ctaTitle", label: "상담 CTA 제목", type: "text", wide: true, section: "상담 CTA", sectionId: "cta" },
            { path: "home.ctaLead", label: "상담 CTA 안내", type: "textarea", wide: true, section: "상담 CTA", sectionId: "cta" }
          ]
        }
      ]
    },
    {
      id: "about",
      label: "학원소개",
      groups: [
        {
          id: "greeting",
          label: "인사말",
          fields: [
            { path: "about.pageTitle", label: "페이지 제목", type: "text", wide: true, section: "페이지 공통", sectionId: "page" },
            { path: "home.aboutLead", label: "페이지 안내", type: "textarea", wide: true, section: "페이지 공통", sectionId: "page" },
            { path: "about.greetingEyebrow", label: "인사말 영문 라벨", type: "text", section: "페이지 공통", sectionId: "page" },
            { path: "about.greetingTitle", label: "인사말 제목", type: "text", wide: true, section: "페이지 공통", sectionId: "page" },
            { path: "about.philosophyHead", label: "교육 철학 제목", type: "text", wide: true, section: "페이지 공통", sectionId: "page" },
            { path: "about.staffHead", label: "강사진 제목", type: "text", wide: true, section: "페이지 공통", sectionId: "page" },
            { path: "about.greetingIntro", label: "인사 인사말", type: "textarea", wide: true, section: "인사말 본문", sectionId: "greeting-body" },
            { path: "about.greetingP1", label: "본문 1", type: "textarea", wide: true, section: "인사말 본문", sectionId: "greeting-body" },
            { path: "about.greetingP2", label: "본문 2", type: "textarea", wide: true, section: "인사말 본문", sectionId: "greeting-body" },
            { path: "about.greetingP3", label: "본문 3", type: "textarea", wide: true, section: "인사말 본문", sectionId: "greeting-body" },
            { path: "about.greetingP4", label: "본문 4", type: "textarea", wide: true, section: "인사말 본문", sectionId: "greeting-body" },
            { path: "about.greetingSign", label: "서명", type: "text", wide: true, section: "인사말 본문", sectionId: "greeting-body" },
            { path: "about.philosophy1Title", label: "철학 1 제목", type: "text", wide: true, section: "교육 철학", sectionId: "philosophy" },
            { path: "about.philosophy1Body", label: "철학 1 본문", type: "textarea", wide: true, section: "교육 철학", sectionId: "philosophy" },
            { path: "about.philosophy2Title", label: "철학 2 제목", type: "text", wide: true, section: "교육 철학", sectionId: "philosophy" },
            { path: "about.philosophy2Body", label: "철학 2 본문", type: "textarea", wide: true, section: "교육 철학", sectionId: "philosophy" },
            { path: "about.philosophy3Title", label: "철학 3 제목", type: "text", wide: true, section: "교육 철학", sectionId: "philosophy" },
            { path: "about.philosophy3Body", label: "철학 3 본문", type: "textarea", wide: true, section: "교육 철학", sectionId: "philosophy" },
            { path: "about.staffNote", label: "강사진 안내", type: "textarea", wide: true, section: "강사진", sectionId: "staff" }
          ]
        },
        {
          id: "system",
          label: "학원시스템",
          fields: [
            { path: "about.systemEyebrow", label: "학원시스템 영문 라벨", type: "text", section: "학원시스템", sectionId: "system" },
            { path: "about.systemTitle", label: "학원시스템 제목", type: "text", wide: true, section: "학원시스템", sectionId: "system" },
            { path: "about.systemLead", label: "학원시스템 짧은 안내", type: "textarea", wide: true, section: "학원시스템", sectionId: "system" },
            { path: "about.systemBody", label: "학원시스템 본문", type: "textarea", wide: true, section: "학원시스템", sectionId: "system" }
          ]
        },
        {
          id: "roadmap",
          label: "입시로드맵",
          fields: [
            { path: "roadmap.eyebrow", label: "로드맵 영문 라벨", type: "text", section: "로드맵 소개", sectionId: "roadmap-intro" },
            { path: "roadmap.title", label: "로드맵 큰 제목", type: "text", wide: true, section: "로드맵 소개", sectionId: "roadmap-intro" },
            { path: "about.roadmapLead", label: "로드맵 안내", type: "textarea", wide: true, section: "로드맵 소개", sectionId: "roadmap-intro" },
            { path: "roadmap.label1", label: "1단계 라벨", type: "text", section: "1단계", sectionId: "step1" },
            { path: "roadmap.title1", label: "1단계 제목", type: "text", wide: true, section: "1단계", sectionId: "step1" },
            { path: "roadmap.step1", label: "1단계 본문", type: "textarea", wide: true, section: "1단계", sectionId: "step1" },
            { path: "roadmap.label2", label: "2단계 라벨", type: "text", section: "2단계", sectionId: "step2" },
            { path: "roadmap.title2", label: "2단계 제목", type: "text", wide: true, section: "2단계", sectionId: "step2" },
            { path: "roadmap.step2", label: "2단계 본문", type: "textarea", wide: true, section: "2단계", sectionId: "step2" },
            { path: "roadmap.label3", label: "3단계 라벨", type: "text", section: "3단계", sectionId: "step3" },
            { path: "roadmap.title3", label: "3단계 제목", type: "text", wide: true, section: "3단계", sectionId: "step3" },
            { path: "roadmap.step3", label: "3단계 본문", type: "textarea", wide: true, section: "3단계", sectionId: "step3" },
            { path: "roadmap.label4", label: "4단계 라벨", type: "text", section: "4단계", sectionId: "step4" },
            { path: "roadmap.title4", label: "4단계 제목", type: "text", wide: true, section: "4단계", sectionId: "step4" },
            { path: "roadmap.step4", label: "4단계 본문", type: "textarea", wide: true, section: "4단계", sectionId: "step4" },
            { path: "roadmap.label5", label: "5단계 라벨", type: "text", section: "5단계", sectionId: "step5" },
            { path: "roadmap.title5", label: "5단계 제목", type: "text", wide: true, section: "5단계", sectionId: "step5" },
            { path: "roadmap.step5", label: "5단계 본문", type: "textarea", wide: true, section: "5단계", sectionId: "step5" },
            { path: "roadmap.th1", label: "표 헤더 1", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.th2", label: "표 헤더 2", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.th3", label: "표 헤더 3", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.th4", label: "표 헤더 4", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r1c1", label: "표 1행 학년", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r1c2", label: "표 1행 목표", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r1c3", label: "표 1행 과제", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r1c4", label: "표 1행 자료", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r2c1", label: "표 2행 학년", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r2c2", label: "표 2행 목표", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r2c3", label: "표 2행 과제", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r2c4", label: "표 2행 자료", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r3c1", label: "표 3행 학년", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r3c2", label: "표 3행 목표", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r3c3", label: "표 3행 과제", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r3c4", label: "표 3행 자료", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r4c1", label: "표 4행 학년", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r4c2", label: "표 4행 목표", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r4c3", label: "표 4행 과제", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r4c4", label: "표 4행 자료", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r5c1", label: "표 5행 학년", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r5c2", label: "표 5행 목표", type: "text", section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r5c3", label: "표 5행 과제", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.r5c4", label: "표 5행 자료", type: "text", wide: true, section: "로드맵 표", sectionId: "roadmap-table" },
            { path: "roadmap.ctaTitle", label: "로드맵 CTA 제목", type: "text", wide: true, section: "로드맵 CTA", sectionId: "roadmap-cta" },
            { path: "roadmap.ctaLead", label: "로드맵 CTA 안내", type: "textarea", wide: true, section: "로드맵 CTA", sectionId: "roadmap-cta" }
          ]
        },
        {
          id: "admission",
          label: "입학테스트",
          fields: [
            { path: "admission.eyebrow", label: "영문 라벨", type: "text", section: "입학테스트 소개", sectionId: "admission-intro" },
            { path: "admission.pageTitle", label: "페이지 제목", type: "text", wide: true, section: "입학테스트 소개", sectionId: "admission-intro" },
            { path: "admission.lead", label: "입학테스트 안내", type: "textarea", wide: true, section: "입학테스트 소개", sectionId: "admission-intro" },
            { path: "admission.processEyebrow", label: "절차 영문 라벨", type: "text", section: "절차·학년별", sectionId: "admission-process" },
            { path: "admission.processTitle", label: "절차 제목", type: "text", wide: true, section: "절차·학년별", sectionId: "admission-process" },
            { path: "admission.gradeEyebrow", label: "학년별 영문 라벨", type: "text", section: "절차·학년별", sectionId: "admission-process" },
            { path: "admission.gradeTitle", label: "학년별 제목", type: "text", wide: true, section: "절차·학년별", sectionId: "admission-process" },
            { path: "admission.applyEyebrow", label: "신청 영문 라벨", type: "text", section: "신청", sectionId: "admission-apply" },
            { path: "admission.applyTitle", label: "신청 제목", type: "text", wide: true, section: "신청", sectionId: "admission-apply" },
            { path: "admission.applyLead", label: "신청 안내", type: "textarea", wide: true, section: "신청", sectionId: "admission-apply" }
          ]
        }
      ]
    },
    {
      id: "elementary",
      label: "초등부",
      groups: [
        {
          id: "elementary-regular",
          label: "정규프로그램",
          fields: [
            { path: "elementary.pageTitle", label: "페이지 제목", type: "text", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "programs.elementary", label: "초등부 페이지 안내", type: "textarea", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "elementary.regularEyebrow", label: "정규 영문 라벨", type: "text", section: "페이지·정규", sectionId: "regular" },
            { path: "elementary.regularTitle", label: "정규프로그램 제목", type: "text", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "elementary.regular", label: "정규프로그램 안내", type: "textarea", wide: true, section: "페이지·정규", sectionId: "regular" }
          ]
        },
        {
          id: "elementary-clinic",
          label: "클리닉 프로그램",
          fields: [
            { path: "elementary.clinicEyebrow", label: "클리닉 영문 라벨", type: "text", section: "클리닉 프로그램", sectionId: "clinic" },
            { path: "elementary.clinicTitle", label: "클리닉 제목", type: "text", wide: true, section: "클리닉 프로그램", sectionId: "clinic" },
            { path: "elementary.clinic", label: "클리닉 프로그램 안내", type: "textarea", wide: true, section: "클리닉 프로그램", sectionId: "clinic" }
          ]
        },
        {
          id: "elementary-timetable",
          label: "시간표",
          fields: [
            { path: "elementary.timetableEyebrow", label: "시간표 영문 라벨", type: "text", section: "시간표", sectionId: "timetable" },
            { path: "elementary.timetableTitle", label: "시간표 제목", type: "text", wide: true, section: "시간표", sectionId: "timetable" },
            { path: "notices.timetableElementary", label: "시간표 안내", type: "textarea", wide: true, section: "시간표", sectionId: "timetable" },
            { path: "notices.timetableNoteElementary", label: "시간표 참고", type: "textarea", wide: true, section: "시간표", sectionId: "timetable" }
          ]
        },
        {
          id: "elementary-care",
          label: "관리시스템",
          fields: [
            { path: "elementary.careEyebrow", label: "관리 영문 라벨", type: "text", section: "관리시스템", sectionId: "care" },
            { path: "elementary.careTitle", label: "관리시스템 제목", type: "text", wide: true, section: "관리시스템", sectionId: "care" },
            { path: "elementary.care", label: "관리시스템 안내", type: "textarea", wide: true, section: "관리시스템", sectionId: "care" }
          ]
        }
      ]
    },
    {
      id: "middle",
      label: "중등부",
      groups: [
        {
          id: "middle-regular",
          label: "정규프로그램",
          fields: [
            { path: "middle.pageTitle", label: "페이지 제목", type: "text", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "middle.lead", label: "중등부 페이지 안내", type: "textarea", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "middle.regularEyebrow", label: "정규 영문 라벨", type: "text", section: "페이지·정규", sectionId: "regular" },
            { path: "middle.regularTitle", label: "정규프로그램 제목", type: "text", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "middle.regular", label: "정규프로그램 안내", type: "textarea", wide: true, section: "페이지·정규", sectionId: "regular" }
          ]
        },
        {
          id: "middle-exam",
          label: "내신프로그램",
          fields: [
            { path: "middle.examEyebrow", label: "내신 영문 라벨", type: "text", section: "내신프로그램", sectionId: "exam" },
            { path: "middle.examTitle", label: "내신프로그램 제목", type: "text", wide: true, section: "내신프로그램", sectionId: "exam" },
            { path: "middle.exam", label: "내신프로그램 안내", type: "textarea", wide: true, section: "내신프로그램", sectionId: "exam" }
          ]
        },
        {
          id: "middle-timetable",
          label: "시간표",
          fields: [
            { path: "middle.timetableEyebrow", label: "시간표 영문 라벨", type: "text", section: "시간표", sectionId: "timetable" },
            { path: "middle.timetableTitle", label: "시간표 제목", type: "text", wide: true, section: "시간표", sectionId: "timetable" },
            { path: "notices.timetableMiddle", label: "시간표 안내", type: "textarea", wide: true, section: "시간표", sectionId: "timetable" },
            { path: "notices.timetableNote", label: "시간표 참고", type: "textarea", wide: true, section: "시간표", sectionId: "timetable" }
          ]
        },
        {
          id: "middle-care",
          label: "관리시스템",
          fields: [
            { path: "middle.careEyebrow", label: "관리 영문 라벨", type: "text", section: "관리시스템", sectionId: "care" },
            { path: "middle.careTitle", label: "관리시스템 제목", type: "text", wide: true, section: "관리시스템", sectionId: "care" },
            { path: "middle.care", label: "관리시스템 안내", type: "textarea", wide: true, section: "관리시스템", sectionId: "care" }
          ]
        }
      ]
    },
    {
      id: "high",
      label: "고등부",
      groups: [
        {
          id: "high-regular",
          label: "정규프로그램",
          fields: [
            { path: "high.pageTitle", label: "페이지 제목", type: "text", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "high.lead", label: "고등부 페이지 안내", type: "textarea", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "high.regularEyebrow", label: "정규 영문 라벨", type: "text", section: "페이지·정규", sectionId: "regular" },
            { path: "high.regularTitle", label: "정규프로그램 제목", type: "text", wide: true, section: "페이지·정규", sectionId: "regular" },
            { path: "high.regular", label: "정규프로그램 안내", type: "textarea", wide: true, section: "페이지·정규", sectionId: "regular" }
          ]
        },
        {
          id: "high-exam",
          label: "내신프로그램",
          fields: [
            { path: "high.examEyebrow", label: "내신 영문 라벨", type: "text", section: "내신프로그램", sectionId: "exam" },
            { path: "high.examTitle", label: "내신프로그램 제목", type: "text", wide: true, section: "내신프로그램", sectionId: "exam" },
            { path: "high.exam", label: "내신프로그램 안내", type: "textarea", wide: true, section: "내신프로그램", sectionId: "exam" }
          ]
        },
        {
          id: "high-timetable",
          label: "시간표",
          fields: [
            { path: "high.timetableEyebrow", label: "시간표 영문 라벨", type: "text", section: "시간표", sectionId: "timetable" },
            { path: "high.timetableTitle", label: "시간표 제목", type: "text", wide: true, section: "시간표", sectionId: "timetable" },
            { path: "notices.timetableHigh", label: "시간표 안내", type: "textarea", wide: true, section: "시간표", sectionId: "timetable" },
            { path: "notices.timetableNote", label: "시간표 참고", type: "textarea", wide: true, section: "시간표", sectionId: "timetable" }
          ]
        },
        {
          id: "high-care",
          label: "관리시스템",
          fields: [
            { path: "high.careEyebrow", label: "관리 영문 라벨", type: "text", section: "관리시스템", sectionId: "care" },
            { path: "high.careTitle", label: "관리시스템 제목", type: "text", wide: true, section: "관리시스템", sectionId: "care" },
            { path: "high.care", label: "관리시스템 안내", type: "textarea", wide: true, section: "관리시스템", sectionId: "care" }
          ]
        }
      ]
    },
    {
      id: "information",
      label: "입시정보",
      groups: [
        {
          id: "edu",
          label: "교육정보",
          fields: [
            { path: "information.pageTitle", label: "페이지 제목", type: "text", wide: true, section: "교육정보", sectionId: "edu" },
            { path: "home.infoLead", label: "입시정보 페이지 안내", type: "textarea", wide: true, section: "교육정보", sectionId: "edu" },
            { path: "information.eduEyebrow", label: "교육정보 영문 라벨", type: "text", section: "교육정보", sectionId: "edu" },
            { path: "information.eduTitle", label: "교육정보 제목", type: "text", wide: true, section: "교육정보", sectionId: "edu" },
            { path: "notices.eduLead", label: "교육정보 안내", type: "textarea", wide: true, section: "교육정보", sectionId: "edu" },
            { path: "notices.newsPage", label: "교육정보 게시 안내", type: "textarea", wide: true, section: "교육정보", sectionId: "edu" },
            { path: "notices.news", label: "홈 교육정보 안내", type: "textarea", wide: true, section: "교육정보", sectionId: "edu" }
          ]
        },
        {
          id: "events",
          label: "설명회 소식",
          fields: [
            { path: "information.eventEyebrow", label: "설명회 영문 라벨", type: "text", section: "설명회 소식", sectionId: "events" },
            { path: "information.eventTitle", label: "설명회 제목", type: "text", wide: true, section: "설명회 소식", sectionId: "events" },
            { path: "notices.eventLead", label: "설명회 안내", type: "textarea", wide: true, section: "설명회 소식", sectionId: "events" },
            { path: "notices.eventPageTitle", label: "설명회 제목", type: "text", wide: true, section: "설명회 소식", sectionId: "events" },
            { path: "notices.eventPage", label: "설명회 본문", type: "textarea", wide: true, section: "설명회 소식", sectionId: "events" },
            { path: "notices.event", label: "홈 설명회 안내", type: "textarea", wide: true, section: "설명회 소식", sectionId: "events" }
          ]
        },
        {
          id: "notices",
          label: "공지사항",
          fields: [
            { path: "information.noticesTitle", label: "공지사항 제목", type: "text", wide: true, section: "공지 공통", sectionId: "notices-head" },
            { path: "notices.boardLead", label: "공지사항 안내", type: "textarea", wide: true, section: "공지 공통", sectionId: "notices-head" },
            { path: "notices.boardCat1", label: "홈 공지 1 분류", type: "text", section: "공지 1", sectionId: "board1" },
            { path: "notices.boardTitle1", label: "홈 공지 1 제목", type: "text", wide: true, section: "공지 1", sectionId: "board1" },
            { path: "notices.boardMeta1", label: "홈 공지 1 날짜/상태", type: "text", section: "공지 1", sectionId: "board1" },
            { path: "notices.boardCat2", label: "홈 공지 2 분류", type: "text", section: "공지 2", sectionId: "board2" },
            { path: "notices.boardTitle2", label: "홈 공지 2 제목", type: "text", wide: true, section: "공지 2", sectionId: "board2" },
            { path: "notices.boardMeta2", label: "홈 공지 2 날짜/상태", type: "text", section: "공지 2", sectionId: "board2" },
            { path: "notices.boardCat3", label: "홈 공지 3 분류", type: "text", section: "공지 3", sectionId: "board3" },
            { path: "notices.boardTitle3", label: "홈 공지 3 제목", type: "text", wide: true, section: "공지 3", sectionId: "board3" },
            { path: "notices.boardMeta3", label: "홈 공지 3 날짜/상태", type: "text", section: "공지 3", sectionId: "board3" },
            { path: "notices.boardCat4", label: "홈 공지 4 분류", type: "text", section: "공지 4", sectionId: "board4" },
            { path: "notices.boardTitle4", label: "홈 공지 4 제목", type: "text", wide: true, section: "공지 4", sectionId: "board4" },
            { path: "notices.boardMeta4", label: "홈 공지 4 날짜/상태", type: "text", section: "공지 4", sectionId: "board4" }
          ]
        },
        {
          id: "faq",
          label: "FAQ",
          fields: [
            { path: "information.faqEyebrow", label: "FAQ 영문 라벨", type: "text", section: "FAQ 공통", sectionId: "faq-head" },
            { path: "information.faqTitle", label: "FAQ 제목", type: "text", wide: true, section: "FAQ 공통", sectionId: "faq-head" },
            { path: "faq.q1", label: "질문 1", type: "text", wide: true, section: "질문 1", sectionId: "faq1" },
            { path: "faq.a1", label: "답변 1", type: "textarea", wide: true, section: "질문 1", sectionId: "faq1" },
            { path: "faq.q2", label: "질문 2", type: "text", wide: true, section: "질문 2", sectionId: "faq2" },
            { path: "faq.a2", label: "답변 2", type: "textarea", wide: true, section: "질문 2", sectionId: "faq2" },
            { path: "faq.q3", label: "질문 3", type: "text", wide: true, section: "질문 3", sectionId: "faq3" },
            { path: "faq.a3", label: "답변 3", type: "textarea", wide: true, section: "질문 3", sectionId: "faq3" },
            { path: "faq.q4", label: "질문 4", type: "text", wide: true, section: "질문 4", sectionId: "faq4" },
            { path: "faq.a4", label: "답변 4", type: "textarea", wide: true, section: "질문 4", sectionId: "faq4" },
            { path: "faq.q5", label: "질문 5", type: "text", wide: true, section: "질문 5", sectionId: "faq5" },
            { path: "faq.a5", label: "답변 5", type: "textarea", wide: true, section: "질문 5", sectionId: "faq5" },
            { path: "faq.q6", label: "질문 6", type: "text", wide: true, section: "질문 6", sectionId: "faq6" },
            { path: "faq.a6", label: "답변 6", type: "textarea", wide: true, section: "질문 6", sectionId: "faq6" }
          ]
        }
      ]
    }
  ];

  const SITE_FIELDS = [
    { key: "name", label: "학원 이름", type: "text" },
    { key: "phone", label: "전화", type: "text" },
    { key: "address", label: "주소", type: "text", wide: true },
    { key: "hours", label: "운영 시간", type: "textarea", wide: true },
    { key: "owner", label: "대표", type: "text" },
    { key: "bizNo", label: "사업자등록번호", type: "text" },
    { key: "registrationNo", label: "학원등록번호", type: "text" }
  ];

  // 헤더·푸터·페이지 탭에 쓰는 메뉴 이름. href는 바꾸지 않는다.
  const MENU_FIELDS = [
    { key: "about", label: "학원소개", type: "top" },
    { key: "about", item: 0, label: "학원소개 · 인사말" },
    { key: "about", item: 1, label: "학원소개 · 학원시스템" },
    { key: "about", item: 2, label: "학원소개 · 입시로드맵" },
    { key: "about", item: 3, label: "학원소개 · 입학테스트" },
    { key: "elementary", label: "초등부", type: "top" },
    { key: "elementary", item: 0, label: "초등부 · 정규프로그램" },
    { key: "elementary", item: 1, label: "초등부 · 클리닉 프로그램" },
    { key: "elementary", item: 2, label: "초등부 · 시간표" },
    { key: "elementary", item: 3, label: "초등부 · 관리시스템" },
    { key: "middle", label: "중등부", type: "top" },
    { key: "middle", item: 0, label: "중등부 · 정규프로그램" },
    { key: "middle", item: 1, label: "중등부 · 내신프로그램" },
    { key: "middle", item: 2, label: "중등부 · 시간표" },
    { key: "middle", item: 3, label: "중등부 · 관리시스템" },
    { key: "high", label: "고등부", type: "top" },
    { key: "high", item: 0, label: "고등부 · 정규프로그램" },
    { key: "high", item: 1, label: "고등부 · 내신프로그램" },
    { key: "high", item: 2, label: "고등부 · 시간표" },
    { key: "high", item: 3, label: "고등부 · 관리시스템" },
    { key: "information", label: "입시정보", type: "top" },
    { key: "information", item: 0, label: "입시정보 · 교육정보" },
    { key: "information", item: 1, label: "입시정보 · 설명회 소식" },
    { key: "information", item: 2, label: "입시정보 · 공지사항" },
    { key: "information", item: 3, label: "입시정보 · FAQ" }
  ];

  let adminUnlocked = false;
  let pendingLogoImage = null;
  let pendingBannerImages = {};
  let bannerDraft = [];
  let editStamp = { updatedAt: 0, site: null, content: null };
  let memory = { v: 1, updatedAt: 0, site: null, content: null, syncToken: "" };

  const defaults = () => ({
    site: deepClone(window.SITE_DEFAULT || window.SITE || {}),
    content: deepClone(window.CONTENT_DEFAULT || window.CONTENT || {})
  });

  const readPath = (root, path) => path.split(".").reduce((acc, key) => (acc == null ? acc : acc[key]), root);

  const writePath = (root, path, value) => {
    const parts = path.split(".");
    let cursor = root;
    parts.forEach((key, index) => {
      if (index === parts.length - 1) {
        cursor[key] = value;
        return;
      }
      if (!cursor[key] || typeof cursor[key] !== "object") cursor[key] = {};
      cursor = cursor[key];
    });
  };

  const mergeDeep = (base, patch) => {
    if (!patch || typeof patch !== "object") return deepClone(base);
    const out = Array.isArray(base) ? [...base] : { ...base };
    Object.keys(patch).forEach((key) => {
      const next = patch[key];
      if (next && typeof next === "object" && !Array.isArray(next)) {
        out[key] = mergeDeep(base && base[key] ? base[key] : {}, next);
      } else {
        out[key] = next;
      }
    });
    return out;
  };

  const phoneTel = (phone) => String(phone || "").replace(/\D/g, "");

  const isDataImage = (src) => String(src || "").startsWith("data:image/");

  const getToken = () => {
    try {
      return String(localStorage.getItem(TOKEN_KEY) || "").trim();
    } catch (error) {
      return "";
    }
  };

  const setToken = (token) => {
    try {
      const value = String(token || "").trim();
      if (value) localStorage.setItem(TOKEN_KEY, value);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (error) {
      console.error("토큰을 저장하는 중 문제가 발생했습니다.", error);
    }
  };

  const adminPassword = () => {
    try {
      return localStorage.getItem(ADMIN_PASS_KEY) || ADMIN_PASS_DEFAULT;
    } catch (error) {
      return ADMIN_PASS_DEFAULT;
    }
  };

  const ensureAdminPass = () => {
    try {
      if (!localStorage.getItem(ADMIN_PASS_KEY)) localStorage.setItem(ADMIN_PASS_KEY, ADMIN_PASS_DEFAULT);
    } catch (error) {
      console.error("관리자 비밀번호를 저장하지 못했습니다.", error);
    }
  };

  const hasAdminSession = () => {
    try {
      const until = Number(sessionStorage.getItem(ADMIN_SESSION_KEY)) || 0;
      if (until > Date.now()) return true;
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch (error) {
      console.error("관리자 세션을 읽지 못했습니다.", error);
    }
    return false;
  };

  const keepAdminSession = () => {
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, String(Date.now() + ADMIN_SESSION_MS));
    } catch (error) {
      console.error("관리자 세션을 저장하지 못했습니다.", error);
    }
  };

  const bytesToBase64 = (bytes) => {
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  };

  const base64ToBytes = (text) => {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  };

  const toBase64 = (text) => {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary);
  };

  const deriveSyncKey = async (password, salt) => {
    const material = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  };

  const sealSyncToken = async (token, password) => {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveSyncKey(password, salt);
    const cipher = new Uint8Array(await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(token)
    ));
    const packed = new Uint8Array(salt.length + iv.length + cipher.length);
    packed.set(salt, 0);
    packed.set(iv, salt.length);
    packed.set(cipher, salt.length + iv.length);
    return `v1.${bytesToBase64(packed)}`;
  };

  const openSyncToken = async (packed, password) => {
    const raw = String(packed || "");
    if (!raw.startsWith("v1.")) return "";
    const bytes = base64ToBytes(raw.slice(3));
    if (bytes.length < 29) return "";
    const salt = bytes.slice(0, 16);
    const iv = bytes.slice(16, 28);
    const cipher = bytes.slice(28);
    const key = await deriveSyncKey(password, salt);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
    return new TextDecoder().decode(plain).trim();
  };

  const adoptSharedToken = async (password) => {
    if (getToken() || !memory.syncToken) return;
    try {
      const token = await openSyncToken(memory.syncToken, password);
      if (token) setToken(token);
    } catch (error) {
      console.error("공유 토큰을 열지 못했습니다.", error);
    }
  };

  const readLocalPayload = () => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return { v: 1, updatedAt: 0, site: null, content: null, syncToken: "" };
      const parsed = JSON.parse(raw);
      return {
        v: 1,
        updatedAt: Number(parsed.updatedAt) || 0,
        site: parsed.site || null,
        content: parsed.content || null,
        syncToken: typeof parsed.syncToken === "string" ? parsed.syncToken : ""
      };
    } catch (error) {
      console.error("공유 저장 내용을 읽는 중 문제가 발생했습니다.", error);
      return { v: 1, updatedAt: 0, site: null, content: null, syncToken: "" };
    }
  };

  const writeLocalPayload = (payload) => {
    memory = {
      v: 1,
      updatedAt: Number(payload.updatedAt) || Date.now(),
      site: payload.site || null,
      content: payload.content || null,
      syncToken: typeof payload.syncToken === "string" ? payload.syncToken : (memory.syncToken || "")
    };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(memory));
      return true;
    } catch (error) {
      console.error("저장 중 문제가 발생했습니다.", error);
      showToast("저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.");
      return false;
    }
  };

  const currentSite = () => mergeDeep(defaults().site, memory.site || {});
  const currentContent = () => {
    const content = mergeDeep(defaults().content, memory.content || {});
    ensureBannerList(content);
    return content;
  };

  const attachSiteHelpers = (site) => {
    site.phoneTel = phoneTel(site.phone);
    if (site.address) {
      site.mapEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(site.address)}&z=16&output=embed`;
      site.naverMap = `https://map.naver.com/p/search/${encodeURIComponent(site.address)}`;
    }
    // JSON 저장본에는 함수가 없으므로 폼 주소 헬퍼를 다시 붙인다.
    site.formLink = (intent, grade) => {
      const url = new URL(site.formBase);
      url.searchParams.set("usp", "pp_url");
      const intentValue = site.formIntentChoices && site.formIntentChoices[intent];
      if (intentValue) url.searchParams.set(site.formFields.intent, intentValue);
      if (grade && site.formGradeChoices && site.formGradeChoices.includes(grade)) {
        url.searchParams.set(site.formFields.grade, grade);
      }
      return url.toString();
    };
    return site;
  };

  const applyToGlobals = () => {
    const site = attachSiteHelpers(currentSite());
    const content = currentContent();
    window.SITE = site;
    window.CONTENT = content;
    if (typeof window.DcbestApply === "function") window.DcbestApply();
  };

  const parseRemote = (data) => {
    if (!data || typeof data !== "object") return null;
    return {
      v: 1,
      updatedAt: Number(data.updatedAt) || 0,
      site: data.site || null,
      content: data.content || null,
      syncToken: typeof data.syncToken === "string" ? data.syncToken : ""
    };
  };

  const fetchJson = async (url) => {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}t=${Date.now()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" }
    });
    if (!res.ok) throw new Error("remote");
    return res.json();
  };

  const pullRemote = async () => {
    const urls = [REPO_RAW_URL, REPO_FILE];
    const found = await Promise.all(urls.map(async (url) => {
      try {
        return parseRemote(await fetchJson(url));
      } catch (error) {
        return null;
      }
    }));
    return found
      .filter(Boolean)
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))[0] || null;
  };

  const remoteShouldReplace = (remote, local) => {
    if (!remote) return false;
    const localTime = Number(local && local.updatedAt) || 0;
    return !localTime || Number(remote.updatedAt) >= localTime;
  };

  const githubHeaders = (token) => ({
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28"
  });

  const putGithubContents = async (apiUrl, contentBase64, message, token) => {
    const headers = githubHeaders(token);
    const send = async () => {
      let sha = "";
      const meta = await fetch(`${apiUrl}?ref=main`, { headers, cache: "no-store" });
      if (meta.ok) {
        const info = await meta.json();
        sha = info && info.sha ? info.sha : "";
      }
      const body = { message, content: contentBase64, branch: "main" };
      if (sha) body.sha = sha;
      return fetch(apiUrl, { method: "PUT", headers, body: JSON.stringify(body) });
    };
    try {
      let res = await send();
      if (res.status === 409) res = await send();
      if (!res.ok) {
        console.error("공유 저장에 실패했습니다.", res.status);
        return false;
      }
      return true;
    } catch (error) {
      console.error("공유 저장 중 문제가 발생했습니다.", error);
      return false;
    }
  };

  const pushRemotePayload = async (payload) => {
    const token = getToken();
    if (!token) return false;
    const ok = await putGithubContents(
      REPO_API_URL,
      toBase64(JSON.stringify(payload, null, 2)),
      "학원 사이트 내용을 저장합니다.",
      token
    );
    if (!ok) return false;
    writeLocalPayload(payload);
    return true;
  };

  const showToast = (message, duration = 3200) => {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), duration);
  };

  const setAdminStatus = (message, kind) => {
    const status = $("#adminSaveStatus");
    if (!status) return;
    if (!message) {
      status.hidden = true;
      status.textContent = "";
      delete status.dataset.kind;
      return;
    }
    status.hidden = false;
    status.dataset.kind = kind || "info";
    status.textContent = message;
  };

  const updateSyncStatus = () => {
    const status = $("#syncStatus");
    if (!status) return;
    const token = getToken();
    const connected = !!token;
    status.textContent = connected ? "연결됨" : "미연결";
    status.classList.toggle("is-on", connected);
    status.classList.toggle("is-off", !connected);
    const mask = $("#githubTokenMask");
    const maskField = $("#tokenMaskField");
    if (mask) mask.value = connected ? "*".repeat(Math.min(token.length, 12)) : "";
    if (maskField) maskField.hidden = !connected;
    const disconnect = $("#disconnectToken");
    if (disconnect) disconnect.hidden = !connected;
    const saveBtn = $("#saveBtn");
    if (saveBtn && !saveBtn.disabled) {
      saveBtn.textContent = connected ? "저장하고 모든 기기에 반영" : "이 기기에 저장";
    }
    const fold = $("#syncFold");
    if (fold && fold.dataset.ready !== "1") {
      fold.open = !connected;
      fold.dataset.ready = "1";
    }
  };

  const defaultBannerList = () => {
    const fromDefault = defaults().content.home && defaults().content.home.banners;
    if (Array.isArray(fromDefault) && fromDefault.length) return deepClone(fromDefault);
    const hero = (defaults().content.home && defaults().content.home.hero) || {};
    return [{
      id: "banner-1",
      kicker: "",
      title: hero.title || "",
      lead: hero.lead || "",
      buttonLabel: "입학테스트 신청",
      buttonMode: "form",
      buttonHref: "test",
      secondaryLabel: "부서별 프로그램 보기",
      secondaryHref: "#programs",
      image: "img/about.jpg"
    }];
  };

  const normalizeBannerItem = (item, index) => ({
    id: (item && item.id) || `banner-${index + 1}`,
    kicker: (item && item.kicker) || "",
    title: (item && item.title) || "",
    lead: (item && item.lead) || "",
    buttonLabel: (item && item.buttonLabel) || "",
    buttonMode: item && item.buttonMode === "form" ? "form" : "link",
    buttonHref: (item && item.buttonHref) || "",
    secondaryLabel: (item && item.secondaryLabel) || "",
    secondaryHref: (item && item.secondaryHref) || "",
    image: (item && item.image) || "img/about.jpg"
  });

  const ensureBannerList = (content) => {
    if (!content.home) content.home = {};
    const list = Array.isArray(content.home.banners) && content.home.banners.length
      ? content.home.banners
      : defaultBannerList();
    content.home.banners = list.map(normalizeBannerItem);
    if (!content.home.hero) content.home.hero = {};
    content.home.hero.title = content.home.banners[0].title;
    content.home.hero.lead = content.home.banners[0].lead;
    return content.home.banners;
  };

  const newBannerId = () => `banner-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const blankBanner = () => ({
    id: newBannerId(),
    kicker: "",
    title: "새 배너 제목",
    lead: "배너 안내 문구를 입력해 주세요.",
    buttonLabel: "자세히 보기",
    buttonMode: "link",
    buttonHref: "#programs",
    secondaryLabel: "",
    secondaryHref: "",
    image: "img/about.jpg"
  });

  // 같은 문구 경로가 여러 탭에 있어도 이름이 겹치지 않게 칸을 만든다.
  const fieldMarkup = (field, groupId = "site") => {
    const wide = field.wide ? " admin-field--wide" : "";
    if (field.type === "banners") {
      return `<div class="admin-field admin-field--wide admin-banners-wrap" data-admin-banners>
        <div class="admin-banners-head">
          <div>
            <p class="admin-hint">홈 최상단 캐러셀입니다. 최소 1장, 최대 ${BANNER_MAX_COUNT}장. 추천 이미지: ${BANNER_SIZE_HINT}</p>
          </div>
          <div class="admin-banners-head-actions">
            <button type="button" class="admin-mini-btn admin-mini-btn--ghost" data-banner-expand-all>배너 모두 펼치기</button>
            <button type="button" class="admin-mini-btn admin-mini-btn--ghost" data-banner-collapse-all>배너 모두 접기</button>
            <button type="button" class="admin-mini-btn" data-banner-add>배너 추가</button>
          </div>
        </div>
        <div class="admin-banners-list" data-banner-list data-acc-stack="banners"></div>
      </div>`;
    }
    if (field.path) {
      const name = `c__${groupId}__${field.path.replace(/\./g, "_")}`;
      if (field.type === "textarea") {
        return `<div class="admin-field${wide}"><label>${field.label}</label><textarea name="${name}" data-content-path="${field.path}" rows="4"></textarea></div>`;
      }
      return `<div class="admin-field${wide}"><label>${field.label}</label><input name="${name}" data-content-path="${field.path}" type="text" /></div>`;
    }
    const name = field.key;
    if (field.type === "textarea") {
      return `<div class="admin-field${wide}"><label>${field.label}</label><textarea name="${name}" rows="4"></textarea></div>`;
    }
    return `<div class="admin-field${wide}"><label>${field.label}</label><input name="${name}" type="text" /></div>`;
  };

  const menuFieldName = (field) => (field.type === "top"
    ? `menu__${field.key}`
    : `menu__${field.key}__${field.item}`);

  const menuFieldMarkup = (field) => {
    const name = menuFieldName(field);
    const wide = field.type === "top" ? "" : " admin-field--wide";
    const attr = field.type === "top"
      ? `data-menu-key="${field.key}"`
      : `data-menu-key="${field.key}" data-menu-item="${field.item}"`;
    return `<div class="admin-field${wide}"><label>${field.label}</label><input name="${name}" type="text" ${attr} /></div>`;
  };

  const findMenu = (site, key) => (site.menu || []).find((item) => item.key === key);

  const readMenuLabel = (site, field) => {
    const item = findMenu(site, field.key);
    if (!item) return "";
    if (field.type === "top") return item.label || "";
    const entry = item.items && item.items[field.item];
    return entry ? entry[0] || "" : "";
  };

  const writeMenuLabel = (site, field, value) => {
    const item = findMenu(site, field.key);
    if (!item) return;
    const next = String(value || "").trim();
    if (field.type === "top") {
      item.label = next || item.label;
      return;
    }
    if (!Array.isArray(item.items) || !item.items[field.item]) return;
    const href = item.items[field.item][1];
    item.items[field.item] = [next || item.items[field.item][0], href];
  };

  const mountAdminUi = () => {
    if ($("#adminOverlay")) return;
    const siteFields = SITE_FIELDS.map(fieldMarkup).join("");
    const menuFields = MENU_FIELDS.map(menuFieldMarkup).join("");
    const panes = CONTENT_SECTIONS.map((section, index) => {
      const groups = section.groups || [];
      const showSubs = groups.length > 1;
      const subTabs = showSubs
        ? `<div class="admin-subtabs" data-admin-subtabs="${section.id}">${groups.map((group, groupIndex) => `
            <button type="button" class="${groupIndex === 0 ? "is-active" : ""}" data-admin-subtab="${group.id}">${group.label}</button>
          `).join("")}</div>`
        : "";
      const subPanes = groups.map((group, groupIndex) => `
        <div class="admin-subpane${groupIndex === 0 ? " is-active" : ""}" data-admin-subpane="${group.id}">
          ${showSubs ? "" : `<h3 class="admin-group-title">${group.label}</h3>`}
          ${renderGroupSections(group, true)}
        </div>
      `).join("");
      return `
        <div class="admin-pane${index === 0 ? " is-active" : ""}" data-admin-pane="${section.id}">
          ${subTabs}
          ${subPanes}
        </div>
      `;
    }).join("");
    const tabs = CONTENT_SECTIONS.map((section, index) => `
      <button type="button" class="${index === 0 ? "is-active" : ""}" data-admin-tab="${section.id}">${section.label}</button>
    `).join("");

    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="admin-lock" id="adminLock" hidden>
        <form class="admin-lock-card" id="adminLockForm">
          <h2>관리자 확인</h2>
          <p>비밀번호를 입력해 주세요.</p>
          <input type="password" id="adminPassInput" autocomplete="current-password" required />
          <p class="admin-lock-error" id="adminLockError" hidden>비밀번호가 맞지 않습니다.</p>
          <div class="admin-lock-actions">
            <button type="button" class="admin-lock-cancel" id="adminLockCancel">취소</button>
            <button type="submit" class="admin-lock-ok">확인</button>
          </div>
        </form>
      </div>
      <div class="admin-overlay" id="adminOverlay">
        <aside class="admin-panel" role="dialog" aria-modal="true" aria-labelledby="adminTitle">
          <div class="admin-head">
            <div>
              <h2 id="adminTitle">홈페이지 내용 수정</h2>
              <p>메뉴별 공개 문구를 고칩니다. 상위 탭은 메뉴, 아래 탭은 하위 페이지입니다.</p>
            </div>
            <button class="admin-icon-btn" id="adminClose" type="button" aria-label="닫기">×</button>
          </div>
          <form class="admin-body" id="adminForm">
            <details class="admin-fold" id="syncFold">
              <summary>
                <span>PC와 휴대폰 함께 저장</span>
                <span class="sync-status is-off" id="syncStatus">미연결</span>
              </summary>
              <div class="admin-fold-body">
                <p class="sync-note">토큰은 한 번만 넣으면 됩니다. 다른 기기는 관리자 비밀번호만으로 저장됩니다.</p>
                <div class="admin-field" id="tokenMaskField" hidden>
                  <label>연결된 토큰</label>
                  <input id="githubTokenMask" type="text" readonly tabindex="-1" aria-label="연결된 토큰" />
                </div>
                <div class="admin-field">
                  <label>GitHub 토큰 <span class="hint">바꿀 때만 입력하세요. 비워 두면 기존 연결을 유지합니다.</span></label>
                  <input name="githubToken" type="password" autocomplete="off" placeholder="ghp_ 로 시작하는 값" />
                  <a class="token-link" href="${TOKEN_CREATE_URL}" target="_blank" rel="noopener noreferrer">토큰 만들기 (Generate token 클릭)</a>
                </div>
                <div class="admin-sync-actions">
                  <button type="button" class="text-btn" id="disconnectToken" hidden>연결 끊기</button>
                </div>
                <div class="admin-pass-change">
                  <p class="sync-note">이 기기의 관리자 비밀번호입니다. 다른 기기에 이미 저장돼 있으면, 그 기기에서도 같은 비밀번호로 바꿔 주세요.</p>
                  <div class="admin-field">
                    <label>현재 비밀번호</label>
                    <input type="password" name="currentPass" autocomplete="current-password" />
                  </div>
                  <div class="admin-field">
                    <label>새 비밀번호</label>
                    <input type="password" name="newPass" autocomplete="new-password" />
                  </div>
                  <div class="admin-field">
                    <label>새 비밀번호 확인</label>
                    <input type="password" name="newPassAgain" autocomplete="new-password" />
                  </div>
                  <button type="button" class="admin-mini-btn" id="changePassBtn">비밀번호 변경</button>
                </div>
              </div>
            </details>

            <details class="admin-fold" open>
              <summary><span>학원 정보</span></summary>
              <div class="admin-fold-body">
                <div class="admin-fields">
                  ${siteFields}
                  <div class="admin-field admin-field--wide">
                    <label>로고</label>
                    <div class="admin-logo-row">
                      <img id="logoPreview" src="" alt="로고 미리보기" />
                      <input id="logoFile" type="file" accept="image/*" />
                      <button type="button" class="admin-mini-btn" id="logoClear">기본 로고</button>
                    </div>
                  </div>
                </div>
              </div>
            </details>

            <details class="admin-fold">
              <summary><span>메뉴 이름</span></summary>
              <div class="admin-fold-body">
                <p class="sync-note">헤더·푸터·페이지 탭에 보이는 메뉴 이름입니다. 링크 주소는 그대로 두고 이름만 바꿉니다.</p>
                <div class="admin-fields">${menuFields}</div>
              </div>
            </details>

            <div class="admin-tabs" id="adminContentTabs">${tabs}</div>
            ${panes}
          </form>
          <div class="admin-foot">
            <p class="admin-save-status" id="adminSaveStatus" hidden></p>
            <div class="admin-foot-actions">
              <button class="reset-btn" id="resetBtn" type="button">문구 되돌리기</button>
              <button class="save-btn" id="saveBtn" type="button">이 기기에 저장</button>
            </div>
          </div>
        </aside>
      </div>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>
    `;
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  };

  const syncBannerDraftFromDom = () => {
    const list = $("[data-banner-list]");
    if (!list) return bannerDraft;
    const cards = [...list.querySelectorAll("[data-banner-card]")];
    bannerDraft = cards.map((card, index) => {
      const id = card.dataset.bannerId || newBannerId();
      const mode = String(card.querySelector("[data-banner-field=\"buttonMode\"]")?.value || "link");
      const prev = bannerDraft.find((item) => item.id === id);
      const image = pendingBannerImages[id]
        || String(card.querySelector("[data-banner-field=\"image\"]")?.value || "").trim()
        || (prev && prev.image)
        || "img/about.jpg";
      return normalizeBannerItem({
        id,
        kicker: card.querySelector("[data-banner-field=\"kicker\"]")?.value,
        title: card.querySelector("[data-banner-field=\"title\"]")?.value,
        lead: card.querySelector("[data-banner-field=\"lead\"]")?.value,
        buttonLabel: card.querySelector("[data-banner-field=\"buttonLabel\"]")?.value,
        buttonMode: mode,
        buttonHref: card.querySelector("[data-banner-field=\"buttonHref\"]")?.value,
        secondaryLabel: card.querySelector("[data-banner-field=\"secondaryLabel\"]")?.value,
        secondaryHref: card.querySelector("[data-banner-field=\"secondaryHref\"]")?.value,
        image
      }, index);
    });
    return bannerDraft;
  };

  const escapeAttr = (value) => String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
  const escapeHtml = (value) => String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // 접힘 상태는 탭을 바꿔도 유지되도록 세션에 둔다.
  const readAccordionState = () => {
    try {
      const raw = sessionStorage.getItem(ACCORDION_STATE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      return {};
    }
  };

  let accordionState = readAccordionState();

  const persistAccordionState = () => {
    try {
      sessionStorage.setItem(ACCORDION_STATE_KEY, JSON.stringify(accordionState));
    } catch (error) {
      console.error("접힘 상태를 저장하지 못했습니다.", error);
    }
  };

  const isAccordionOpen = (id, defaultOpen = false) => {
    if (Object.prototype.hasOwnProperty.call(accordionState, id)) return !!accordionState[id];
    return !!defaultOpen;
  };

  const setAccordionOpen = (id, open) => {
    accordionState[id] = !!open;
    persistAccordionState();
  };

  const applyAccordionDom = (root, open) => {
    if (!root) return;
    const btn = root.querySelector(":scope > .admin-acc-head .admin-acc-toggle");
    const panel = root.querySelector(":scope > .admin-acc-panel");
    const hint = btn && btn.querySelector(".admin-acc-hint");
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (panel) panel.hidden = !open;
    if (hint) hint.textContent = open ? "접기" : "펼치기";
    root.classList.toggle("is-open", open);
  };

  const setAccordionDomOpen = (root, open) => {
    if (!root) return;
    const id = root.dataset.adminAcc;
    if (id) setAccordionOpen(id, open);
    applyAccordionDom(root, open);
  };

  const accordionItemMarkup = (id, title, bodyHtml, { defaultOpen = false, extraHead = "", titleHtml = "" } = {}) => {
    const open = isAccordionOpen(id, defaultOpen);
    const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, "-");
    const panelId = `acc-panel-${safeId}`;
    const btnId = `acc-btn-${safeId}`;
    return `
      <div class="admin-acc${open ? " is-open" : ""}" data-admin-acc="${escapeAttr(id)}">
        <div class="admin-acc-head">
          <button type="button" class="admin-acc-toggle" id="${btnId}" aria-expanded="${open ? "true" : "false"}" aria-controls="${panelId}">
            <span class="admin-acc-title">${titleHtml || escapeHtml(title)}</span>
            <span class="admin-acc-hint">${open ? "접기" : "펼치기"}</span>
          </button>
          ${extraHead}
        </div>
        <div class="admin-acc-panel" id="${panelId}" role="region" aria-labelledby="${btnId}" ${open ? "" : "hidden"}>
          ${bodyHtml}
        </div>
      </div>
    `;
  };

  const accordionToolbarMarkup = (scope) => `
    <div class="admin-acc-toolbar" data-acc-scope="${escapeAttr(scope)}">
      <button type="button" class="admin-mini-btn admin-mini-btn--ghost" data-acc-expand-all>모두 펼치기</button>
      <button type="button" class="admin-mini-btn admin-mini-btn--ghost" data-acc-collapse-all>모두 접기</button>
    </div>
  `;

  // 같은 sectionId끼리 묶어 접이식 단락을 만든다.
  const groupFieldsBySection = (fields, groupId) => {
    const sections = [];
    let current = null;
    (fields || []).forEach((field, index) => {
      const sectionId = field.sectionId || `auto-${index}`;
      const key = `${groupId}__${sectionId}`;
      if (!current || current.key !== key) {
        current = {
          key,
          id: key,
          label: field.section || field.label || "편집 항목",
          fields: []
        };
        sections.push(current);
      }
      current.fields.push(field);
    });
    return sections;
  };

  const renderGroupSections = (group, firstOpen = true) => {
    const sections = groupFieldsBySection(group.fields, group.id);
    const body = sections.map((section, index) => {
      const fieldsHtml = section.fields.map((field) => fieldMarkup(field, group.id)).join("");
      return accordionItemMarkup(
        `sec:${section.id}`,
        section.label,
        `<div class="admin-fields">${fieldsHtml}</div>`,
        { defaultOpen: firstOpen && index === 0 }
      );
    }).join("");
    return `${accordionToolbarMarkup(group.id)}<div class="admin-acc-stack" data-acc-stack="${group.id}">${body}</div>`;
  };


  const bannerCardMarkup = (banner, index, total) => {
    const isForm = banner.buttonMode === "form";
    const preview = pendingBannerImages[banner.id] || banner.image || "img/about.jpg";
    const storedImage = isDataImage(banner.image) ? "" : (banner.image || "img/about.jpg");
    const body = `
        <div class="admin-fields">
          <div class="admin-field"><label>작은 제목(선택)</label><input data-banner-field="kicker" type="text" value="${escapeAttr(banner.kicker)}" /></div>
          <div class="admin-field admin-field--wide"><label>제목</label><textarea data-banner-field="title" rows="3">${escapeHtml(banner.title)}</textarea></div>
          <div class="admin-field admin-field--wide"><label>안내 문구</label><textarea data-banner-field="lead" rows="3">${escapeHtml(banner.lead)}</textarea></div>
          <div class="admin-field"><label>버튼 글자</label><input data-banner-field="buttonLabel" type="text" value="${escapeAttr(banner.buttonLabel)}" /></div>
          <div class="admin-field">
            <label>버튼 종류</label>
            <select data-banner-field="buttonMode">
              <option value="link"${isForm ? "" : " selected"}>링크</option>
              <option value="form"${isForm ? " selected" : ""}>입학테스트 폼</option>
            </select>
          </div>
          <div class="admin-field admin-field--wide">
            <label>버튼 주소 <span class="hint">링크면 페이지/URL, 폼이면 test 등 의도 키</span></label>
            <input data-banner-field="buttonHref" type="text" value="${escapeAttr(banner.buttonHref)}" />
          </div>
          <div class="admin-field"><label>보조 버튼 글자</label><input data-banner-field="secondaryLabel" type="text" value="${escapeAttr(banner.secondaryLabel)}" /></div>
          <div class="admin-field"><label>보조 버튼 주소</label><input data-banner-field="secondaryHref" type="text" value="${escapeAttr(banner.secondaryHref)}" /></div>
          <div class="admin-field admin-field--wide">
            <label>배너 이미지</label>
            <p class="admin-hint">추천 크기: ${BANNER_SIZE_HINT}. 올리면 가로 최대 1920px로 줄여 JPG로 압축합니다.</p>
            <div class="admin-banner-image-row">
              <img data-banner-preview src="${escapeAttr(preview)}" alt="배너 ${index + 1} 미리보기" />
              <div class="admin-banner-image-controls">
                <input data-banner-file type="file" accept="image/*" />
                <input data-banner-field="image" type="hidden" value="${escapeAttr(storedImage)}" />
                <button type="button" class="admin-mini-btn admin-mini-btn--ghost" data-banner-image-reset>기본 이미지</button>
              </div>
            </div>
          </div>
        </div>`;
    const actions = `
          <div class="admin-banner-card-actions">
            <button type="button" class="admin-mini-btn admin-mini-btn--ghost" data-banner-up ${index === 0 ? "disabled" : ""}>위로</button>
            <button type="button" class="admin-mini-btn admin-mini-btn--ghost" data-banner-down ${index >= total - 1 ? "disabled" : ""}>아래로</button>
            <button type="button" class="admin-mini-btn admin-mini-btn--danger" data-banner-remove ${total <= 1 ? "disabled" : ""}>삭제</button>
          </div>`;
    // 배너는 기본으로 첫 장만 펼친다. 접힘 상태는 배너 id로 기억한다.
    return `
      <article class="admin-banner-card" data-banner-card data-banner-id="${escapeAttr(banner.id)}">
        ${accordionItemMarkup(`banner:${banner.id}`, `배너 ${index + 1}`, body, {
          defaultOpen: index === 0,
          extraHead: actions
        })}
      </article>
    `;
  };

  const renderBannerEditor = () => {
    const list = $("[data-banner-list]");
    if (!list) return;
    const items = bannerDraft.map(normalizeBannerItem);
    bannerDraft = items;
    list.innerHTML = items.map((banner, index) => bannerCardMarkup(banner, index, items.length)).join("");
  };

  const fillAdminForm = () => {
    const form = $("#adminForm");
    if (!form) return;
    const site = currentSite();
    const content = deepClone(currentContent());
    ensureBannerList(content);
    SITE_FIELDS.forEach((field) => {
      const input = form.elements[field.key];
      if (input) input.value = site[field.key] == null ? "" : String(site[field.key]);
    });
    MENU_FIELDS.forEach((field) => {
      const input = form.elements[menuFieldName(field)];
      if (input) input.value = readMenuLabel(site, field);
    });
    form.querySelectorAll("[data-content-path]").forEach((input) => {
      const value = readPath(content, input.dataset.contentPath);
      input.value = value == null ? "" : String(value);
    });
    pendingLogoImage = null;
    pendingBannerImages = {};
    bannerDraft = deepClone(content.home.banners);
    // 기기 저장본의 data URL 이미지는 숨은 칸에 넣지 않으므로 pending으로 유지한다.
    bannerDraft.forEach((banner) => {
      if (isDataImage(banner.image)) pendingBannerImages[banner.id] = banner.image;
    });
    renderBannerEditor();
    const preview = $("#logoPreview");
    if (preview) preview.src = site.logo || "img/logo-custom.png";
    const file = $("#logoFile");
    if (file) file.value = "";
    const tokenField = form.elements.githubToken;
    if (tokenField) tokenField.value = "";
    updateSyncStatus();
  };

  const readAdminForm = () => {
    const form = $("#adminForm");
    const site = deepClone(currentSite());
    const content = deepClone(currentContent());
    if (!form) return { site, content };
    SITE_FIELDS.forEach((field) => {
      const input = form.elements[field.key];
      if (input) site[field.key] = String(input.value || "").trim();
    });
    site.phoneTel = phoneTel(site.phone);
    if (!Array.isArray(site.menu)) site.menu = deepClone(defaults().site.menu || []);
    MENU_FIELDS.forEach((field) => {
      const input = form.elements[menuFieldName(field)];
      if (input) writeMenuLabel(site, field, input.value);
    });
    // 같은 경로가 여러 칸에 있으면 나중에 읽은 값으로 맞춘다.
    form.querySelectorAll("[data-content-path]").forEach((input) => {
      writePath(content, input.dataset.contentPath, String(input.value || "").trim());
    });
    if (pendingLogoImage !== null) site.logo = pendingLogoImage;
    const banners = syncBannerDraftFromDom().map((banner) => {
      const next = { ...banner };
      if (pendingBannerImages[banner.id]) next.image = pendingBannerImages[banner.id];
      return next;
    });
    if (!content.home) content.home = {};
    content.home.banners = banners.length ? banners : defaultBannerList();
    if (!content.home.hero) content.home.hero = {};
    content.home.hero.title = content.home.banners[0].title;
    content.home.hero.lead = content.home.banners[0].lead;
    return { site, content };
  };

  const isAdminDirty = () => {
    const form = $("#adminForm");
    if (!form || !editStamp.site || !editStamp.content) return false;
    if (pendingLogoImage !== null) return true;
    if (Object.keys(pendingBannerImages).length) return true;
    const tokenField = form.elements.githubToken;
    if (tokenField && String(tokenField.value || "").trim()) return true;
    if (["currentPass", "newPass", "newPassAgain"].some((name) => form.elements[name] && String(form.elements[name].value || "").trim())) {
      return true;
    }
    for (const field of SITE_FIELDS) {
      const input = form.elements[field.key];
      if (!input) continue;
      const saved = editStamp.site[field.key] == null ? "" : String(editStamp.site[field.key]);
      if (String(input.value).trim() !== saved.trim()) return true;
    }
    for (const field of MENU_FIELDS) {
      const input = form.elements[menuFieldName(field)];
      if (!input) continue;
      if (String(input.value).trim() !== String(readMenuLabel(editStamp.site, field)).trim()) return true;
    }
    for (const input of form.querySelectorAll("[data-content-path]")) {
      const saved = readPath(editStamp.content, input.dataset.contentPath);
      if (String(input.value).trim() !== String(saved == null ? "" : saved).trim()) return true;
    }
    const currentBanners = syncBannerDraftFromDom();
    const savedBanners = ensureBannerList(deepClone(editStamp.content));
    if (JSON.stringify(currentBanners) !== JSON.stringify(savedBanners)) return true;
    return false;
  };

  const openAdmin = () => {
    const fold = $("#syncFold");
    if (fold) delete fold.dataset.ready;
    fillAdminForm();
    editStamp = {
      updatedAt: Number(memory.updatedAt) || 0,
      site: deepClone(currentSite()),
      content: deepClone(currentContent())
    };
    $("#adminOverlay").classList.add("open");
    document.body.style.overflow = "hidden";
  };

  const closeAdmin = ({ force } = {}) => {
    if (!force && isAdminDirty()) {
      const ok = window.confirm("저장하지 않은 수정이 있습니다. 닫으면 이번 수정은 사라집니다. 닫을까요?");
      if (!ok) return;
    }
    setAdminStatus("");
    $("#adminOverlay").classList.remove("open");
    document.body.style.overflow = "";
  };

  const openAdminGate = async () => {
    ensureAdminPass();
    if (hasAdminSession()) {
      adminUnlocked = true;
      await adoptSharedToken(adminPassword());
      openAdmin();
      return;
    }
    const lock = $("#adminLock");
    const input = $("#adminPassInput");
    const error = $("#adminLockError");
    if (!lock) {
      openAdmin();
      return;
    }
    if (error) error.hidden = true;
    if (input) input.value = "";
    lock.hidden = false;
    if (input) input.focus();
  };

  const closeAdminGate = () => {
    const lock = $("#adminLock");
    if (lock) lock.hidden = true;
  };

  const submitAdminGate = async (event) => {
    event.preventDefault();
    ensureAdminPass();
    const input = $("#adminPassInput");
    const error = $("#adminLockError");
    let saved = ADMIN_PASS_DEFAULT;
    try {
      saved = localStorage.getItem(ADMIN_PASS_KEY) || ADMIN_PASS_DEFAULT;
    } catch (readError) {
      console.error("관리자 비밀번호를 읽지 못했습니다.", readError);
    }
    if (!input || input.value.trim() !== saved) {
      if (error) error.hidden = false;
      return;
    }
    adminUnlocked = true;
    keepAdminSession();
    await adoptSharedToken(input.value.trim());
    closeAdminGate();
    openAdmin();
  };

  const readLogoFile = (file) => new Promise((resolve, reject) => {
    try {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("이미지 파일만 올릴 수 있습니다."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const max = 512;
          const scale = Math.min(1, max / Math.max(image.width, image.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/png"));
        };
        image.onerror = () => reject(new Error("이미지를 읽지 못했습니다."));
        image.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error("파일을 읽지 못했습니다."));
      reader.readAsDataURL(file);
    } catch (error) {
      reject(error);
    }
  });

  // 배너 이미지는 가로 1920 이하 JPG로 줄여 용량을 낮춘다.
  const readBannerFile = (file) => new Promise((resolve, reject) => {
    try {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("이미지 파일만 올릴 수 있습니다."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const maxW = 1920;
          const maxH = 1200;
          const scale = Math.min(1, maxW / image.width, maxH / image.height);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#101824";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          let quality = 0.82;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          // localStorage·GitHub 부담을 줄이기 위해 대략 450KB 아래로 맞춘다.
          while (dataUrl.length > 600000 && quality > 0.55) {
            quality -= 0.08;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          resolve(dataUrl);
        };
        image.onerror = () => reject(new Error("이미지를 읽지 못했습니다."));
        image.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error("파일을 읽지 못했습니다."));
      reader.readAsDataURL(file);
    } catch (error) {
      reject(error);
    }
  });

  const stripLogoDataUrl = (site) => {
    const next = { ...site };
    if (!isDataImage(next.logo)) return next;
    const prev = memory.site && memory.site.logo;
    next.logo = prev && !isDataImage(prev) ? prev : (defaults().site.logo || "img/logo-custom.png");
    return next;
  };

  const stripBannerDataUrls = (content) => {
    const next = deepClone(content);
    if (!next.home || !Array.isArray(next.home.banners)) return next;
    const prevList = memory.content && Array.isArray(memory.content.home?.banners)
      ? memory.content.home.banners
      : defaultBannerList();
    next.home.banners = next.home.banners.map((banner, index) => {
      if (!isDataImage(banner.image)) return banner;
      const prev = prevList[index];
      const fallback = prev && !isDataImage(prev.image) ? prev.image : "img/about.jpg";
      return { ...banner, image: fallback };
    });
    return next;
  };

  const uploadLogoIfNeeded = async (site, token) => {
    const next = { ...site };
    if (!isDataImage(next.logo)) return next;
    const raw = String(next.logo).split(",")[1];
    if (!raw) return stripLogoDataUrl(next);
    const ok = await putGithubContents(LOGO_API_URL, raw, "학원 로고를 저장합니다.", token);
    if (!ok) throw new Error("logo");
    next.logo = `${LOGO_FILE_PATH}?v=${Date.now()}`;
    return next;
  };

  const uploadBannersIfNeeded = async (content, token) => {
    const next = deepClone(content);
    if (!next.home || !Array.isArray(next.home.banners)) return { content: next, failed: false };
    let failed = false;
    const uploaded = [];
    for (let index = 0; index < next.home.banners.length; index += 1) {
      const banner = next.home.banners[index];
      if (!isDataImage(banner.image)) {
        uploaded.push(banner);
        continue;
      }
      const raw = String(banner.image).split(",")[1];
      if (!raw) {
        failed = true;
        uploaded.push({ ...banner, image: "img/about.jpg" });
        continue;
      }
      const safeId = String(banner.id || `banner-${index + 1}`).replace(/[^a-zA-Z0-9_-]/g, "");
      const filePath = `${BANNER_DIR}/${safeId || `banner-${index + 1}`}.jpg`;
      const apiUrl = `${BANNER_API_BASE}/${safeId || `banner-${index + 1}`}.jpg`;
      const ok = await putGithubContents(apiUrl, raw, `히어로 배너 이미지를 저장합니다. (${index + 1})`, token);
      if (!ok) {
        failed = true;
        const prev = memory.content && memory.content.home && memory.content.home.banners
          && memory.content.home.banners[index];
        uploaded.push({
          ...banner,
          image: prev && !isDataImage(prev.image) ? prev.image : "img/about.jpg"
        });
        continue;
      }
      uploaded.push({ ...banner, image: `${filePath}?v=${Date.now()}` });
    }
    next.home.banners = uploaded;
    if (!next.home.hero) next.home.hero = {};
    next.home.hero.title = uploaded[0].title;
    next.home.hero.lead = uploaded[0].lead;
    return { content: next, failed };
  };

  const rememberTokenFromForm = () => {
    const form = $("#adminForm");
    const field = form && form.elements.githubToken;
    if (field && String(field.value || "").trim()) setToken(field.value);
  };

  const applyRemote = (remote) => {
    if (!remote) return;
    writeLocalPayload({
      updatedAt: remote.updatedAt || Date.now(),
      site: remote.site,
      content: remote.content,
      syncToken: remote.syncToken || memory.syncToken || ""
    });
    applyToGlobals();
    if ($("#adminOverlay") && $("#adminOverlay").classList.contains("open")) fillAdminForm();
    if (adminUnlocked) adoptSharedToken(adminPassword()).then(() => updateSyncStatus());
  };

  const disconnectSharedToken = async () => {
    const ok = window.confirm(isAdminDirty()
      ? "연결을 끊을까요? 저장하지 않은 수정은 포함되지 않고, 다른 기기도 비밀번호만으로는 다시 연결되지 않습니다."
      : "GitHub 연결을 끊을까요? 다른 기기도 비밀번호만으로는 다시 연결되지 않습니다.");
    if (!ok) return;
    if (!getToken()) {
      setToken("");
      updateSyncStatus();
      setAdminStatus("이 기기에는 연결된 토큰이 없습니다.", "info");
      return;
    }
    setAdminStatus("연결을 끊는 중입니다.", "busy");
    try {
      const remote = await pullRemote();
      const remoteNewer = remote && Number(remote.updatedAt) > Number(memory.updatedAt || 0);
      const payload = {
        v: 1,
        updatedAt: Date.now(),
        site: remoteNewer ? remote.site : currentSite(),
        content: remoteNewer ? remote.content : currentContent(),
        syncToken: ""
      };
      const pushed = await pushRemotePayload(payload);
      if (!pushed) {
        setAdminStatus("서버 연결 정보는 지우지 못했습니다. 토큰 권한을 확인해 주세요.", "error");
        return;
      }
      setToken("");
      updateSyncStatus();
      setAdminStatus("연결을 끊었습니다. 다시 연결하려면 토큰을 새로 넣어야 합니다.", "ok");
      showToast("연결을 끊었습니다.");
    } catch (error) {
      console.error("연결을 끊지 못했습니다.", error);
      setAdminStatus("연결을 끊지 못했습니다. 네트워크를 확인해 주세요.", "error");
    }
  };

  const changeAdminPassword = async () => {
    const form = $("#adminForm");
    if (!form) return;
    const current = String(form.elements.currentPass?.value || "").trim();
    const next = String(form.elements.newPass?.value || "").trim();
    const again = String(form.elements.newPassAgain?.value || "").trim();
    if (!current || current !== adminPassword()) {
      setAdminStatus("현재 비밀번호가 맞지 않습니다.", "error");
      return;
    }
    if (next.length < 4) {
      setAdminStatus("새 비밀번호는 4자 이상으로 입력해 주세요.", "error");
      return;
    }
    if (next !== again) {
      setAdminStatus("새 비밀번호가 서로 다릅니다.", "error");
      return;
    }
    try {
      localStorage.setItem(ADMIN_PASS_KEY, next);
    } catch (error) {
      console.error("관리자 비밀번호를 바꾸지 못했습니다.", error);
      setAdminStatus("비밀번호를 저장하지 못했습니다.", "error");
      return;
    }
    ["currentPass", "newPass", "newPassAgain"].forEach((name) => {
      if (form.elements[name]) form.elements[name].value = "";
    });
    const token = getToken();
    if (!token) {
      setAdminStatus("비밀번호를 바꿨습니다. 다른 기기에 이전 비밀번호가 있으면 그 기기에서도 바꿔 주세요.", "ok");
      showToast("비밀번호를 바꿨습니다.", 5200);
      return;
    }
    setAdminStatus("비밀번호를 바꿨습니다. 다른 기기용 연결 정보를 갱신하는 중입니다.", "busy");
    try {
      const remote = await pullRemote();
      const remoteNewer = remote && Number(remote.updatedAt) > Number(memory.updatedAt || 0);
      const payload = {
        v: 1,
        updatedAt: Date.now(),
        site: remoteNewer ? remote.site : currentSite(),
        content: remoteNewer ? remote.content : currentContent(),
        syncToken: await sealSyncToken(token, next)
      };
      const pushed = await pushRemotePayload(payload);
      if (!pushed) {
        setAdminStatus("이 기기 비밀번호는 바꿨습니다. 다른 기기용 연결 정보는 올리지 못했습니다.", "error");
        return;
      }
      setAdminStatus("비밀번호를 바꿨습니다. 다른 기기에 이전 비밀번호가 있으면 그 기기에서도 바꿔 주세요.", "ok");
      showToast("비밀번호를 바꿨습니다.", 5200);
    } catch (error) {
      console.error("비밀번호로 연결 정보를 잠그지 못했습니다.", error);
      setAdminStatus("이 기기 비밀번호는 바꿨습니다. 다른 기기용 연결 정보는 잠그지 못했습니다.", "error");
    }
  };

  const initAdmin = () => {
    mountAdminUi();
    const openBtn = $("#adminOpen");
    const closeBtn = $("#adminClose");
    const overlay = $("#adminOverlay");
    const saveBtn = $("#saveBtn");
    const resetBtn = $("#resetBtn");
    if (!openBtn || !overlay) return;

    openBtn.addEventListener("click", openAdminGate);
    const lockForm = $("#adminLockForm");
    const lockCancel = $("#adminLockCancel");
    if (lockForm) lockForm.addEventListener("submit", submitAdminGate);
    if (lockCancel) lockCancel.addEventListener("click", closeAdminGate);
    if (closeBtn) closeBtn.addEventListener("click", closeAdmin);
    overlay.addEventListener("click", (event) => {
      if (event.target.id === "adminOverlay") closeAdmin();
    });

    const tabs = $("#adminContentTabs");
    if (tabs) {
      tabs.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-admin-tab]");
        if (!btn) return;
        const id = btn.dataset.adminTab;
        tabs.querySelectorAll("[data-admin-tab]").forEach((node) => {
          node.classList.toggle("is-active", node === btn);
        });
        $$("[data-admin-pane]").forEach((pane) => {
          pane.classList.toggle("is-active", pane.dataset.adminPane === id);
        });
      });
    }

    // 하위 메뉴 탭을 눌러 같은 상위 메뉴 안의 편집 칸을 바꾼다.
    $$("[data-admin-subtabs]").forEach((subtabs) => {
      subtabs.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-admin-subtab]");
        if (!btn) return;
        const id = btn.dataset.adminSubtab;
        const pane = subtabs.closest("[data-admin-pane]");
        if (!pane) return;
        subtabs.querySelectorAll("[data-admin-subtab]").forEach((node) => {
          node.classList.toggle("is-active", node === btn);
        });
        pane.querySelectorAll("[data-admin-subpane]").forEach((subpane) => {
          subpane.classList.toggle("is-active", subpane.dataset.adminSubpane === id);
        });
      });
    });

    const adminForm = $("#adminForm");
    if (adminForm) {
      // 같은 문구가 여러 탭에 있으면 입력값을 함께 맞춘다.
      adminForm.addEventListener("input", (event) => {
        const input = event.target.closest("[data-content-path]");
        if (!input) return;
        const path = input.dataset.contentPath;
        adminForm.querySelectorAll(`[data-content-path="${path}"]`).forEach((node) => {
          if (node !== input) node.value = input.value;
        });
      });

      // 접이식 단락·배너 헤더 토글과 모두 펼치기/접기.
      adminForm.addEventListener("click", (event) => {
        const toggle = event.target.closest(".admin-acc-toggle");
        if (toggle) {
          event.preventDefault();
          const root = toggle.closest("[data-admin-acc]");
          if (!root) return;
          const nextOpen = toggle.getAttribute("aria-expanded") !== "true";
          setAccordionDomOpen(root, nextOpen);
          return;
        }

        const expandBtn = event.target.closest("[data-acc-expand-all]");
        const collapseBtn = event.target.closest("[data-acc-collapse-all]");
        if (expandBtn || collapseBtn) {
          const toolbar = (expandBtn || collapseBtn).closest("[data-acc-scope]");
          const scope = toolbar && toolbar.dataset.accScope;
          const stack = scope
            ? adminForm.querySelector(`[data-acc-stack="${scope}"]`)
            : null;
          const roots = stack
            ? [...stack.querySelectorAll("[data-admin-acc]")]
            : [];
          roots.forEach((root) => setAccordionDomOpen(root, !!expandBtn));
        }
      });
    }

    const file = $("#logoFile");
    const clearBtn = $("#logoClear");
    const preview = $("#logoPreview");
    if (file) {
      file.addEventListener("change", () => {
        const picked = file.files && file.files[0];
        if (!picked) return;
        readLogoFile(picked)
          .then((dataUrl) => {
            pendingLogoImage = dataUrl;
            if (preview) preview.src = dataUrl;
            showToast("로고를 올렸습니다. 저장을 누르면 반영됩니다.");
          })
          .catch((error) => {
            console.error("로고를 읽는 중 문제가 발생했습니다.", error);
            showToast(error.message || "로고를 올리지 못했습니다.");
          });
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        const fallback = defaults().site.logo || "img/logo-custom.png";
        pendingLogoImage = fallback;
        if (preview) preview.src = fallback;
        if (file) file.value = "";
      });
    }

    // 히어로 배너 추가·삭제·순서·이미지 업로드.
    const bannersWrap = $("[data-admin-banners]");
    if (bannersWrap) {
      bannersWrap.addEventListener("click", (event) => {
        const expandAll = event.target.closest("[data-banner-expand-all]");
        const collapseAll = event.target.closest("[data-banner-collapse-all]");
        if (expandAll || collapseAll) {
          bannersWrap.querySelectorAll("[data-admin-acc]").forEach((root) => {
            setAccordionDomOpen(root, !!expandAll);
          });
          return;
        }
        const addBtn = event.target.closest("[data-banner-add]");
        if (addBtn) {
          syncBannerDraftFromDom();
          if (bannerDraft.length >= BANNER_MAX_COUNT) {
            showToast(`배너는 최대 ${BANNER_MAX_COUNT}장까지 넣을 수 있습니다.`);
            return;
          }
          const fresh = blankBanner();
          // 새로 추가한 배너는 바로 편집할 수 있게 펼친다.
          setAccordionOpen(`banner:${fresh.id}`, true);
          bannerDraft.push(fresh);
          renderBannerEditor();
          return;
        }
        const card = event.target.closest("[data-banner-card]");
        if (!card) return;
        const id = card.dataset.bannerId;
        syncBannerDraftFromDom();
        const index = bannerDraft.findIndex((item) => item.id === id);
        if (index < 0) return;
        if (event.target.closest("[data-banner-remove]")) {
          if (bannerDraft.length <= 1) {
            showToast("배너는 최소 1장은 남겨 주세요.");
            return;
          }
          bannerDraft.splice(index, 1);
          delete pendingBannerImages[id];
          renderBannerEditor();
          return;
        }
        if (event.target.closest("[data-banner-up]") && index > 0) {
          const [item] = bannerDraft.splice(index, 1);
          bannerDraft.splice(index - 1, 0, item);
          renderBannerEditor();
          return;
        }
        if (event.target.closest("[data-banner-down]") && index < bannerDraft.length - 1) {
          const [item] = bannerDraft.splice(index, 1);
          bannerDraft.splice(index + 1, 0, item);
          renderBannerEditor();
          return;
        }
        if (event.target.closest("[data-banner-image-reset]")) {
          const fallback = defaultBannerList()[Math.min(index, defaultBannerList().length - 1)]?.image || "img/about.jpg";
          delete pendingBannerImages[id];
          bannerDraft[index].image = fallback;
          renderBannerEditor();
        }
      });
      bannersWrap.addEventListener("change", (event) => {
        const input = event.target.closest("[data-banner-file]");
        if (!input) return;
        const card = input.closest("[data-banner-card]");
        if (!card) return;
        const id = card.dataset.bannerId;
        const picked = input.files && input.files[0];
        if (!picked) return;
        readBannerFile(picked)
          .then((dataUrl) => {
            pendingBannerImages[id] = dataUrl;
            const previewNode = card.querySelector("[data-banner-preview]");
            if (previewNode) previewNode.src = dataUrl;
            const hidden = card.querySelector("[data-banner-field=\"image\"]");
            if (hidden) hidden.value = dataUrl;
            showToast("배너 이미지를 올렸습니다. 저장을 누르면 반영됩니다.");
          })
          .catch((error) => {
            console.error("배너 이미지를 읽는 중 문제가 발생했습니다.", error);
            showToast(error.message || "배너 이미지를 올리지 못했습니다.");
          });
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener("click", async () => {
        rememberTokenFromForm();
        updateSyncStatus();
        const data = readAdminForm();
        if (!data.site.name) {
          setAdminStatus("학원 이름은 반드시 입력해 주세요.", "error");
          showToast("학원 이름은 반드시 입력해 주세요.");
          return;
        }
        if (!data.content.home.banners || !data.content.home.banners.length) {
          setAdminStatus("히어로 배너는 최소 1장이 필요합니다.", "error");
          showToast("히어로 배너는 최소 1장이 필요합니다.");
          return;
        }
        saveBtn.disabled = true;
        setAdminStatus("저장 중입니다. 서버에 반영될 때까지 이 창을 닫지 마세요.", "busy");
        try {
          const remote = await pullRemote();
          const remoteAt = Number((remote && remote.updatedAt) || 0);
          if (remoteAt && editStamp.updatedAt && remoteAt > editStamp.updatedAt) {
            const ok = window.confirm("다른 기기에서 더 최근에 저장되었습니다. 지금 수정한 내용으로 덮어쓸까요?");
            if (!ok) return;
          }
          if (!writeLocalPayload({
            updatedAt: Date.now(),
            site: data.site,
            content: data.content,
            syncToken: memory.syncToken || ""
          })) return;
          applyToGlobals();
          editStamp = {
            updatedAt: Number(memory.updatedAt) || 0,
            site: deepClone(currentSite()),
            content: deepClone(currentContent())
          };
          pendingLogoImage = null;
          pendingBannerImages = {};
          const token = getToken();
          if (!token) {
            closeAdmin({ force: true });
            showToast("이 기기에 저장했습니다. 토큰을 연결하면 다른 기기에도 올라갑니다.", 5200);
            return;
          }

          let siteForRemote = data.site;
          let contentForRemote = data.content;
          let logoFailed = false;
          let bannerFailed = false;
          try {
            siteForRemote = await uploadLogoIfNeeded(data.site, token);
          } catch (error) {
            console.error("로고 파일을 올리지 못했습니다.", error);
            siteForRemote = stripLogoDataUrl(data.site);
            logoFailed = true;
          }
          if (isDataImage(siteForRemote.logo)) siteForRemote = stripLogoDataUrl(siteForRemote);

          try {
            const uploaded = await uploadBannersIfNeeded(data.content, token);
            contentForRemote = uploaded.content;
            bannerFailed = uploaded.failed;
          } catch (error) {
            console.error("배너 이미지를 올리지 못했습니다.", error);
            contentForRemote = stripBannerDataUrls(data.content);
            bannerFailed = true;
          }

          const payload = {
            v: 1,
            updatedAt: Date.now(),
            site: siteForRemote,
            content: contentForRemote,
            syncToken: memory.syncToken || ""
          };
          try {
            payload.syncToken = await sealSyncToken(token, adminPassword());
          } catch (sealError) {
            console.error("공유 토큰을 잠그지 못했습니다.", sealError);
          }
          const synced = await pushRemotePayload(payload);
          applyToGlobals();
          if (synced && (logoFailed || bannerFailed)) {
            closeAdmin({ force: true });
            showToast("글은 저장했습니다. 일부 이미지 파일은 올리지 못했습니다. 토큰 권한을 확인해 주세요.", 5200);
          } else if (synced) {
            closeAdmin({ force: true });
            showToast("저장했습니다. PC와 휴대폰에 함께 반영됩니다.", 4200);
          } else {
            setAdminStatus("이 기기에는 저장했습니다. 서버에는 반영되지 않았습니다. 토큰 권한을 확인해 주세요.", "error");
            showToast("서버에는 반영되지 않았습니다. 토큰 권한을 확인해 주세요.", 5200);
          }
        } finally {
          saveBtn.disabled = false;
          const status = $("#adminSaveStatus");
          if (status && status.dataset.kind === "busy") setAdminStatus("");
          updateSyncStatus();
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        const ok = window.confirm("학원 정보와 공개 문구를 처음 내용으로 되돌릴까요?\n저장해야 반영됩니다.");
        if (!ok) return;
        memory.site = null;
        memory.content = null;
        pendingBannerImages = {};
        fillAdminForm();
        pendingLogoImage = defaults().site.logo || "img/logo-custom.png";
        const previewNode = $("#logoPreview");
        if (previewNode) previewNode.src = pendingLogoImage;
        showToast("기본 문구로 되돌렸습니다. 저장을 눌러야 반영됩니다.");
      });
    }

    const disconnectBtn = $("#disconnectToken");
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectSharedToken);
    const changePassBtn = $("#changePassBtn");
    if (changePassBtn) changePassBtn.addEventListener("click", changeAdminPassword);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && $("#adminOverlay") && $("#adminOverlay").classList.contains("open")) closeAdmin();
    });

    if (window.location.hash === "#admin") openAdminGate();
  };

  const boot = () => {
    try {
      if (!window.SITE_DEFAULT && window.SITE) window.SITE_DEFAULT = deepClone(window.SITE);
      if (!window.CONTENT_DEFAULT && window.CONTENT) window.CONTENT_DEFAULT = deepClone(window.CONTENT);
      memory = readLocalPayload();
      applyToGlobals();
      initAdmin();
      const syncFromRemote = () => {
        pullRemote()
          .then((remote) => {
            if (remoteShouldReplace(remote, memory)) applyRemote(remote);
          })
          .catch((error) => {
            console.error("공유 저장 내용을 동기화하지 못했습니다.", error);
          });
      };
      syncFromRemote();
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) syncFromRemote();
      });
    } catch (error) {
      console.error("관리자 화면을 준비하는 중 문제가 발생했습니다.", error);
    }
  };

  window.DcbestAdmin = { open: openAdminGate, apply: applyToGlobals };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
