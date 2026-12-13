import Comcigan from "parse-comcigan";

const WORKER_URL = "https://popboard.seojin8550.workers.dev";
const UPDATE_KEY = process.env.COMCIGAN_UPDATE_KEY;
const SCHOOL_CODE = 36880;

if (!UPDATE_KEY) {
  throw new Error("COMCIGAN_UPDATE_KEY 환경 변수가 없습니다.");
}

async function main() {
  const comci = new Comcigan(SCHOOL_CODE);
  const schoolInfo = await comci.schoolInfo();
  const grades = {};

  for (let grade = 1; grade <= schoolInfo.classes.length; grade++) {
    grades[grade] = {};
    const classCount = schoolInfo.classes[grade - 1];

    for (let classNum = 1; classNum <= classCount; classNum++) {
      console.log(`${grade}학년 ${classNum}반 시간표 수집 중...`);
      const result = await comci.timetable({ grade, classNum });
      grades[grade][classNum] = {
        times: result.times || schoolInfo.times.map(item => item.start),
        timetable: result.timetable || []
      };
    }
  }

  const payload = {
    school: "빛가람중학교",
    schoolCode: SCHOOL_CODE,
    changedAt: schoolInfo.changedAt,
    fetchedAt: new Date().toISOString(),
    grades
  };

  const response = await fetch(`${WORKER_URL}/comcigan/update`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Comcigan-Key": UPDATE_KEY
    },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(`Worker 업로드 실패 (${response.status}): ${JSON.stringify(result)}`);
  }

  console.log("컴시간 업데이트 완료:", result);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
