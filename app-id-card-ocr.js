const PLAYER_ID_CARD_GEMINI_MAX_BASE64_LENGTH = 5000000;
const PLAYER_ID_CARD_MONTHS = {
  "มกราคม": 1, "ม.ค.": 1, "ม.ค": 1,
  "กุมภาพันธ์": 2, "ก.พ.": 2, "ก.พ": 2,
  "มีนาคม": 3, "มี.ค.": 3, "มี.ค": 3,
  "เมษายน": 4, "เม.ย.": 4, "เม.ย": 4,
  "พฤษภาคม": 5, "พ.ค.": 5, "พ.ค": 5,
  "มิถุนายน": 6, "มิ.ย.": 6, "มิ.ย": 6,
  "กรกฎาคม": 7, "ก.ค.": 7, "ก.ค": 7,
  "สิงหาคม": 8, "ส.ค.": 8, "ส.ค": 8,
  "กันยายน": 9, "ก.ย.": 9, "ก.ย": 9,
  "ตุลาคม": 10, "ต.ค.": 10, "ต.ค": 10,
  "พฤศจิกายน": 11, "พ.ย.": 11, "พ.ย": 11,
  "ธันวาคม": 12, "ธ.ค.": 12, "ธ.ค": 12
};
const PLAYER_ID_CARD_ENGLISH_MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
  apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7,
  aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10,
  october: 10, nov: 11, november: 11, dec: 12, december: 12
};
function playerIdCardNormalizeDigits(value) {
  return String(value || "").normalize("NFC").replace(/[๐-๙]/g, (digit) => String("๐๑๒๓๔๕๖๗๘๙".indexOf(digit)));
}

function playerIdCardStripLeadingFieldLabels(value) {
  let text = String(value || "").trim();
  const labelPattern = /^(?:[\s/:：|–—-]*)(?:เลข\s*ประจำตัว\s*ประชาชน|เลข\s*ประจำตัว|ชื่อ\s*ตัวและชื่อ\s*สกุล|ชื่อ\s*และ\s*นามสกุล|ชื่อ\s*[-–]?\s*(?:นาม)?สกุล|เกิด\s*วันที่|วัน\s*เกิด|วัน\s*เดือน\s*ปี\s*เกิด|วัน\s*\/\s*เดือน\s*\/\s*ปี\s*เกิด|ที่อยู่(?:ตามทะเบียนบ้าน)?|identification\s*(?:number|no\.?)|id\s*(?:number|no\.?)|name(?:\s*[- ]?\s*last\s*name)?|date\s*of\s*birth|birth\s*date|birthdate|dob|address|nationality|religion|gender|date\s*of\s*issue|date\s*of\s*expiry)(?=$|[\s:：/|–—-])(?:[\s:：/|–—-]+)?/i;
  for (let count = 0; count < 4; count += 1) {
    const match = text.match(labelPattern);
    if (!match) break;
    text = text.slice(match[0].length).trim();
  }
  return text;
}

function playerIdCardMakeIsoDate(year, month, day) {
  year = Number(year);
  month = Number(month);
  day = Number(day);
  if (year > 2400) year -= 543;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function playerIdCardBirthDate(text) {
  const normalized = playerIdCardNormalizeDigits(text)
    .split(/\r?\n/)
    .map((line) => line
      .replace(/(?<=[\u0E00-\u0E7F])\s+(?=[\u0E00-\u0E7F])/gu, "")
      .replace(/\s*\.\s*/g, "."))
    .join("\n");
  const label = /(?:เกิด\s*วันที(?:่)?|วัน\s*เกิด|วัน\s*เดือน\s*ปี\s*เกิด|วัน\s*\/\s*เดือน\s*\/\s*ปี\s*เกิด|date\s*of\s*birth|birth\s*date|birthdate|dob)/i;
  const match = label.exec(normalized);
  if (!match) return "";
  const dateText = playerIdCardStripLeadingFieldLabels(
    normalized.slice(match.index + match[0].length, match.index + match[0].length + 100)
  );
  let dateMatch = dateText.match(/^\s*[:：]?\s*(\d{4})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})/);
  if (dateMatch) return playerIdCardMakeIsoDate(dateMatch[1], dateMatch[2], dateMatch[3]);
  dateMatch = dateText.match(/^\s*[:：]?\s*(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})/);
  if (dateMatch) return playerIdCardMakeIsoDate(dateMatch[3], dateMatch[2], dateMatch[1]);

  const monthNames = Object.keys(PLAYER_ID_CARD_MONTHS)
    .concat(Object.keys(PLAYER_ID_CARD_ENGLISH_MONTHS))
    .sort((left, right) => right.length - left.length)
    .map((month) => month.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  dateMatch = dateText.match(new RegExp(`^\\s*[:：]?\\s*(\\d{1,2})\\s*(${monthNames})\\.?\\s*(?:พ\\.ศ\\.?\\s*)?(\\d{4})`, "i"));
  if (!dateMatch) return "";
  const monthName = dateMatch[2].toLocaleLowerCase();
  const month = PLAYER_ID_CARD_MONTHS[dateMatch[2]] || PLAYER_ID_CARD_ENGLISH_MONTHS[monthName];
  return month ? playerIdCardMakeIsoDate(dateMatch[3], month, dateMatch[1]) : "";
}

function playerIdCardIsFieldLabel(line) {
  const normalizedLine = playerIdCardNormalizeAddressLine(line);
  return /^\s*(?:เลข\s*ประจำตัว\s*ประชาชน|เลข\s*ประจำตัว|ที่อยู่|address|เกิด\s*วันที่|เกิด\s*วันที|วัน\s*เกิด|วัน\s*เดือน\s*ปี\s*เกิด|วัน\s*\/\s*เดือน\s*\/\s*ปี\s*เกิด|เพศ|ศาสนา|สัญชาติ|วันออกบัตร|วันหมดอายุ|วันสิ้นอายุ|ชื่อ\s*ตัวและชื่อ\s*สกุล|ชื่อ\s*[-–]?\s*(?:นาม)?สกุล|name(?:\s*[- ]?\s*last\s*name)?|identification|id\s*(?:no|number)|date\s*of\s*birth|birth\s*date|birthdate|dob|nationality|religion|date\s*of\s*issue|date\s*of\s*expiry)/i.test(normalizedLine)
    || /(?:วัน.*หมดอาย|หมดอาย|สิ้นอาย)/u.test(normalizedLine);
}

function playerIdCardReadLabeledValue(lines, labelPattern, maxLines = 4) {
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(labelPattern);
    if (!match) continue;
    const firstLineValue = playerIdCardStripLeadingFieldLabels(
      lines[index].slice(match[0].length).replace(/^[\s:：-]+/, "")
    );
    const values = firstLineValue ? [firstLineValue] : [];
    for (let nextIndex = index + 1; nextIndex < lines.length; nextIndex += 1) {
      const line = lines[nextIndex].trim();
      if (!line) continue;
      if (playerIdCardIsFieldLabel(line) || values.length >= maxLines) break;
      values.push(line);
    }
    if (values.length) return values.join(" ").replace(/\s{2,}/g, " ").trim();
  }
  return "";
}

function playerIdCardNormalizeAddressLine(value) {
  let line = String(value || "").trim();
  const thaiCount = (line.match(/[\u0E00-\u0E7F]/g) || []).length;
  const spacedThaiCount = (line.match(/[\u0E00-\u0E7F]\s+[\u0E00-\u0E7F]/g) || []).length;
  if (thaiCount && spacedThaiCount / Math.max(1, thaiCount - 1) > 0.35) {
    line = line.replace(/(?<=[\u0E00-\u0E7F])\s+(?=[\u0E00-\u0E7F])/gu, "");
  }
  return line.replace(/\s+/g, " ").trim();
}

function playerIdCardReadAddressFromLine(value) {
  let line = playerIdCardNormalizeAddressLine(value);
  if (/(?:วัน(?:ที่|เดือน|เกิด|หมดอายุ|สิ้นอายุ)|date\s+of|birth\s+date|birthdate|expiry|issue|เลข\s*ประจำตัว|national|ชื่อ\s*ตัว|name)/i.test(line)) return "";

  const marker = /(?:หมู่(?:บ้าน|ที่)?|ตำบล|ต\s*\.|อำเภอ|อ\s*\.|จังหวัด|จ\s*\.|แขวง|เขต|ถนน|ซอย|ตรอก|บ้านเลขที่|เลขที่|รหัสไปรษณีย์)/u;
  const match = marker.exec(line);
  if (!match) return "";

  const prefix = line.slice(0, match.index);
  const houseNumber = prefix.match(/(?:^|[^\d])(\d{1,4}(?:\/\d{1,4})?)\s*$/);
  line = `${houseNumber ? `${houseNumber[1]} ` : ""}${line.slice(match.index)}`;
  line = line
    .replace(/[\s=|~`"'“”’‘-]+$/g, "")
    .replace(/\s+/g, " ")
    .replace(/(\d)(?=(?:หมู่(?:บ้าน|ที่)?|ต\s*\.|อ\s*\.|จ\s*\.|ตำบล|อำเภอ|จังหวัด|แขวง|เขต|ถนน|ซอย|ตรอก))/gu, "$1 ")
    .replace(/(?<=[\u0E00-\u0E7F])(?=(?:ต\s*\.|อ\s*\.|จ\s*\.|ตำบล|อำเภอ|จังหวัด|แขวง|เขต|ถนน|ซอย|ตรอก|หมู่บ้าน))/gu, " ")
    .replace(/หมู่ที(?=\s*\d)/gu, "หมู่ที่")
    .replace(/หมู่(?:ที่)?\s*(?=\d)/gu, "หมู่ที่ ")
    .replace(/([ตอจ])\s*\.\s*/gu, "$1.")
    .replace(/(ตำบล|อำเภอ|จังหวัด|แขวง|เขต|ถนน|ซอย|ตรอก|หมู่บ้าน|รหัสไปรษณีย์)\s*/gu, "$1 ")
    .replace(/\s+/g, " ")
    .trim();
  return line;
}

function playerIdCardAddressProvince(value) {
  const match = String(value || "").match(/(?:จังหวัด|จ\s*\.)\s*[\u0E00-\u0E7F]+/u);
  return match ? match[0] : "";
}

function playerIdCardAddressProvinceName(value) {
  return playerIdCardAddressProvince(value)
    .replace(/^(?:จังหวัด|จ\s*\.)\s*/u, "")
    .replace(/\s+/g, "");
}

function playerIdCardAddressHasProvince(value) {
  return Boolean(playerIdCardAddressProvince(value));
}

function playerIdCardAddressWithoutProvince(value) {
  const address = playerIdCardNormalizeAddressLine(value);
  const province = playerIdCardAddressProvince(address);
  const withoutProvince = province ? address.slice(0, address.indexOf(province)).trim() : address;
  return withoutProvince.replace(/([ตอจ])\s*\.\s*/gu, "$1.").replace(/\s+/g, " ").trim();
}

function playerIdCardTrimAfterProvince(value) {
  const address = String(value || "").replace(/\s+/g, " ").trim();
  const province = /(?:จังหวัด|จ\s*\.)\s*[\u0E00-\u0E7F]+/u.exec(address);
  return province ? address.slice(0, province.index + province[0].length).trim() : address;
}

function playerIdCardMergeAddressValues(values) {
  const candidates = values.filter(Boolean);
  let address = candidates.find((candidate) => !/^\s*(?:จังหวัด|จ\s*\.)/u.test(candidate)) || candidates[0] || "";
  if (!address) return "";

  for (const candidate of candidates) {
    if (playerIdCardAddressHasProvince(address) || !playerIdCardAddressHasProvince(candidate)) continue;
    address = /^\s*(?:จังหวัด|จ\s*\.)/u.test(candidate)
      ? `${address} ${candidate}`
      : candidate;
  }
  return playerIdCardTrimAfterProvince(address);
}

function playerIdCardReadAddress(lines) {
  const labelPattern = /(?:ที่อยู่(?:ตามทะเบียนบ้าน)?|address)\s*[:：]?\s*/i;
  let labeled = "";
  for (let index = 0; index < lines.length; index += 1) {
    const match = labelPattern.exec(lines[index]);
    if (!match) continue;
    labeled = playerIdCardReadLabeledValue(
      [lines[index].slice(match.index), ...lines.slice(index + 1)],
      /^\s*(?:ที่อยู่(?:ตามทะเบียนบ้าน)?|address)\s*[:：]?\s*/i,
      4
    );
    if (labeled) break;
  }
  const candidates = lines.map(playerIdCardReadAddressFromLine).filter(Boolean);
  return playerIdCardMergeAddressValues([labeled, ...candidates]);
}

function playerIdCardReadName(lines) {
  const normalizedLines = lines.map((line) => line.replace(/(?<=[\u0E00-\u0E7F])\s+(?=[\u0E00-\u0E7F])/g, ""));
  const labels = [
    {
      language: "thai",
      pattern: /(?:ชื่อ\s*ตัวและชื่อ\s*สกุล|ชื่อ\s*และ\s*นามสกุล|ชื่อ\s*[-–]?\s*(?:นาม)?สกุล)\s*[:：]?\s*/i
    },
    {
      language: "latin",
      pattern: /name(?:\s*[- ]?\s*last\s*name)?\s*[:：]?\s*/i
    }
  ];
  const candidates = [];
  labels.forEach(({ language, pattern }) => {
    normalizedLines.forEach((line, index) => {
      const match = line.match(pattern);
      if (!match) return;
      if (language === "latin" && /(?:last|la|st)\s*$|surname\s*$/i.test(line.slice(0, match.index))) return;
      let value = playerIdCardStripLeadingFieldLabels(
        line.slice(match.index + match[0].length).replace(/^[\s:：-]+/, "")
      );
      if (!value) {
        for (let nextIndex = index + 1; nextIndex < normalizedLines.length; nextIndex += 1) {
          const nextLine = normalizedLines[nextIndex].trim();
          if (!nextLine) continue;
          if (playerIdCardIsFieldLabel(nextLine)) break;
          value = nextLine;
          break;
        }
      }
      if (!value) return;

      let prefix = "";
      if (language === "thai") {
        const englishText = /[A-Za-z]/.exec(value);
        if (englishText) value = value.slice(0, englishText.index).trim();
        value = value.replace(/ด\s*\.\s*ญ\s*\./gu, "ด.ญ.").replace(/ด\s*\.\s*ช\s*\./gu, "ด.ช.");
        const titleMatch = value.match(/^(เด็กหญิง|เด็กชาย|นางสาว|นาย|นาง|ด\.?\s*ญ\.?|ด\.?\s*ช\.?)\s*/u);
        if (titleMatch) {
          const title = titleMatch[1].replace(/\s+/gu, "");
          prefix = /^(?:ด\.?ญ\.?)$/u.test(title) ? "ด.ญ."
            : /^(?:ด\.?ช\.?)$/u.test(title) ? "ด.ช."
              : title;
          value = value.slice(titleMatch[0].length).trim();
        }
      } else {
        value = value.replace(/^(?:miss|mr|mrs|ms|master)\.?\s+/i, "");
      }
      const thaiCount = (value.match(/[\u0E00-\u0E7F]/g) || []).length;
      const latinCount = (value.match(/[A-Za-z]/g) || []).length;
      const spacedThaiCount = (value.match(/[\u0E00-\u0E7F]\s+[\u0E00-\u0E7F]/g) || []).length;
      const thaiSpacingRate = spacedThaiCount / Math.max(1, thaiCount - 1);
      if (language === "thai" && thaiCount && thaiSpacingRate > 0.35) {
        value = value.replace(/(?<=[\u0E00-\u0E7F])\s+(?=[\u0E00-\u0E7F])/g, "");
        value = value.replace(/^(เด็กหญิง|เด็กชาย|นางสาว|นาย|นาง)(?=[\u0E00-\u0E7F])/u, "$1 ");
      }

      const scriptCount = language === "thai" ? thaiCount : latinCount;
      if (!scriptCount) return;
      const fragmentationPenalty = language === "thai" ? thaiSpacingRate * 20 : 0;
      candidates.push({
        value: value.replace(/\s{2,}/g, " ").trim(),
        language,
        prefix,
        score: scriptCount * 2 - fragmentationPenalty + (language === "thai" ? 12 : 0)
      });
    });
  });
  const thaiCandidate = candidates
    .filter(({ language }) => language === "thai")
    .sort((left, right) => right.score - left.score)[0];
  const candidate = thaiCandidate || candidates.sort((left, right) => right.score - left.score)[0];
  if (!candidate) return { name: "", surname: "" };
  if (candidate.language === "thai") {
    const segments = typeof Intl.Segmenter === "function"
      ? [...new Intl.Segmenter("th", { granularity: "word" }).segment(candidate.value)]
        .filter((segment) => segment.isWordLike)
        .map((segment) => segment.segment)
      : candidate.value.split(/\s+/).filter(Boolean);
    return {
      name: [candidate.prefix, segments[0] || candidate.value].filter(Boolean).join(" "),
      surname: segments.slice(1).join("")
    };
  }
  const words = candidate.value.split(/\s+/).filter(Boolean);
  return { name: words[0] || candidate.value, surname: words.slice(1).join(" ") };
}

function playerIdCardReadEnglishSurname(lines) {
  for (const line of lines) {
    const match = line.match(/\b(?:last\s*name|surname|(?:la)?st\s*name)\b\s*[:：-]?\s*([A-Za-z][A-Za-z'’-]*)/i);
    if (match) return match[1];
  }
  return "";
}

function playerIdCardNationalIdChecksumIsValid(id) {
  if (!/^\d{13}$/.test(id)) return false;
  const digits = id.split("").map(Number);
  const sum = digits.slice(0, 12).reduce((total, digit, index) => total + digit * (13 - index), 0);
  return (11 - (sum % 11)) % 10 === digits[12];
}

function playerIdCardNationalId(lines) {
  const labelPattern = /(?:บัตร\s*ประจำตัว\s*ประชาชน|เลข\s*ประจ(?:ำ|ํา)ตัว\s*ประชาชน|เลข\s*ประจำตัว|thai\s*national|identification\s*(?:number|no\.?)\b|id\s*(?:number|no\.?)\b)/i;
  const similarDigits = { O: "0", Q: "0", D: "0", I: "1", L: "1", Z: "2", S: "5", G: "6", B: "8" };
  const sources = [];
  let invalidCandidate = false;
  let partialDigits = 0;
  for (let index = 0; index < lines.length; index += 1) {
    const normalizedLine = lines[index].replace(/(?<=[\u0E00-\u0E7F])\s+(?=[\u0E00-\u0E7F])/g, "");
    const match = normalizedLine.match(labelPattern);
    if (!match) continue;
    for (let offset = 0; offset < 2 && index + offset < lines.length; offset += 1) {
      const source = offset === 0 ? normalizedLine.slice(match.index + match[0].length) : lines[index + offset];
      sources.push({ text: source, labeled: true, idRelated: true });
    }
  }
  lines.forEach((line, index) => {
    sources.push({ text: line, labeled: false, idRelated: false });
  });
  for (const source of sources) {
    const normalized = playerIdCardNormalizeDigits(source.text).toUpperCase();
    const observedDigits = normalized.replace(/\D/g, "");
    const numericOnlyLine = /^[\s0-9๐-๙.,|:;()[\]-]+$/.test(source.text);
    if ((source.idRelated || (!source.labeled && numericOnlyLine)) && observedDigits.length >= 10 && observedDigits.length < 13) {
      partialDigits = Math.max(partialDigits, observedDigits.length);
    }
    const characters = normalized.replace(/[^0-9OQDILZSBG]/g, "");
    if (characters.length < 13 || (!source.labeled && characters.length > 16)) continue;
    if (!source.labeled && (characters.length !== 13 || !numericOnlyLine)) continue;
    for (let start = 0; start + 13 <= characters.length; start += 1) {
      const observed = characters.slice(start, start + 13);
      if (/^\d{13}$/.test(observed)) {
        if (playerIdCardNationalIdChecksumIsValid(observed)) return { value: observed, invalid: false, corrected: false };
        invalidCandidate = true;
      }
      if (!source.labeled || /^\d{13}$/.test(observed)) continue;
      const candidate = observed.replace(/[OQDILZSBG]/g, (character) => similarDigits[character]);
      if (playerIdCardNationalIdChecksumIsValid(candidate)) return { value: candidate, invalid: false, corrected: true };
    }
  }
  return { value: "", invalid: invalidCandidate, corrected: false, partialDigits };
}

function parsePlayerIdCardText(ocrText) {
  const lines = playerIdCardNormalizeDigits(ocrText).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const personName = playerIdCardReadName(lines);
  const surname = personName.surname || playerIdCardReadEnglishSurname(lines);
  const address = playerIdCardReadAddress(lines);
  const nationalId = playerIdCardNationalId(lines);
  return {
    name: personName.name,
    surname,
    birthDate: playerIdCardBirthDate(lines.join("\n")),
    nationalId: nationalId.value,
    address,
    invalidNationalId: nationalId.invalid,
    correctedNationalId: nationalId.corrected,
    partialNationalIdDigits: nationalId.partialDigits || 0
  };
}

function playerIdCardFieldCount(extracted) {
  return ["name", "surname", "birthDate", "nationalId", "address"].filter((key) => extracted[key]).length;
}

function playerIdCardFormField(form, key) {
  return form?.elements?.namedItem?.(key)
    || form?.querySelector?.(`[name="${key}"]`)
    || null;
}

function applyPlayerIdCardValues(form, extracted) {
  const filled = [];
  ["name", "surname", "birthDate", "nationalId", "address"].forEach((key) => {
    const input = playerIdCardFormField(form, key);
    if (!input || !extracted[key]) return;
    const currentValue = String(input.value || "").trim();
    if (currentValue) {
      if (key === "address"
        && !playerIdCardAddressHasProvince(currentValue)
        && playerIdCardAddressHasProvince(extracted.address)
        && playerIdCardAddressWithoutProvince(currentValue) === playerIdCardAddressWithoutProvince(extracted.address)) {
        input.value = `${currentValue} ${playerIdCardAddressProvince(extracted.address)}`.replace(/\s+/g, " ").trim();
        filled.push(key);
      }
      return;
    }
    input.value = extracted[key];
    filled.push(key);
  });
  const birthDate = playerIdCardFormField(form, "birthDate")?.value;
  const ageInput = playerIdCardFormField(form, "age");
  if (ageInput && !String(ageInput.value || "").trim() && birthDate) {
    const age = rosterImportAge(birthDate);
    if (age !== "") {
      ageInput.value = String(age);
      filled.push("age");
    }
  }
  return filled;
}

async function playerIdCardFunctionErrorMessage(error) {
  const fallback = error?.message || "Gemini API อ่านภาพไม่สำเร็จ";
  const response = error?.context;
  if (!response || typeof response.clone !== "function") return fallback;

  const body = await response.clone().text();
  if (!body) return fallback;
  let payload;
  try {
    payload = JSON.parse(body);
  } catch (parseError) {
    if (parseError instanceof SyntaxError) return fallback;
    throw parseError;
  }
  if (typeof payload?.error !== "string") return fallback;

  if (payload.error === "Gemini API timed out") {
    const timeoutSeconds = Number(payload.timeoutSeconds);
    return Number.isInteger(timeoutSeconds) && timeoutSeconds > 0
      ? `Gemini API ใช้เวลาเกิน ${timeoutSeconds} วินาที โปรดลองอีกครั้ง`
      : "Gemini API ใช้เวลานานเกินกำหนด โปรดลองอีกครั้ง";
  }

  const providerStatus = Number(payload.providerStatus);
  const providerMessage = {
    400: "Gemini API ปฏิเสธรูปภาพหรือรูปแบบคำขอ",
    401: "ตรวจสอบ GEMINI_API_KEY และสิทธิ์ Gemini API",
    403: "ตรวจสอบ GEMINI_API_KEY และสิทธิ์การเรียก Gemini API",
    404: "ไม่พบโมเดล Gemini ที่ตั้งค่าไว้",
    429: "โควตาหรืออัตราการเรียก Gemini API เต็ม",
    503: "Gemini API ไม่พร้อมชั่วคราว · รอสักครู่แล้วลองอ่านภาพนี้อีกครั้ง"
  }[providerStatus];
  if (providerMessage) return `${providerMessage} (Google HTTP ${providerStatus})`;
  if (Number.isInteger(providerStatus) && providerStatus >= 500) {
    return `Gemini API ขัดข้องชั่วคราว (Google HTTP ${providerStatus})`;
  }
  return payload.error;
}

async function playerIdCardReadWithGemini(bitmap) {
  if (typeof supabaseClient === "undefined" || !supabaseClient?.functions?.invoke) {
    throw new Error("ยังไม่ได้ตั้งค่าการเชื่อมต่อ Gemini API");
  }
  const maxDimension = 2200;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  try {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("เตรียมภาพสำหรับ Gemini API ไม่สำเร็จ");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    const markerIndex = dataUrl.indexOf("base64,");
    if (markerIndex < 0) throw new Error("แปลงภาพสำหรับ Gemini API ไม่สำเร็จ");
    const imageBase64 = dataUrl.slice(markerIndex + "base64,".length);
    if (!imageBase64 || imageBase64.length > PLAYER_ID_CARD_GEMINI_MAX_BASE64_LENGTH) {
      throw new Error("ภาพที่บีบอัดแล้วยังมีขนาดใหญ่เกินไปสำหรับ Gemini API");
    }

    const { data, error } = await supabaseClient.functions.invoke("player-id-card-ocr", {
      body: { imageBase64 }
    });
    if (error) throw new Error(await playerIdCardFunctionErrorMessage(error));
    if (!data || typeof data.text !== "string" || !data.text.trim()) {
      throw new Error("Gemini API ไม่ได้ส่งข้อความที่อ่านได้กลับมา");
    }
    return { extracted: parsePlayerIdCardText(data.text), text: data.text };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function processPlayerIdCardFile(form, file, consentAlreadyGranted = false) {
  const status = form?.querySelector("[data-player-id-card-status]");
  const button = form?.querySelector('[data-action="open-id-card-picker"]');
  const debugPanel = form?.querySelector("[data-player-id-card-debug]");
  const debugText = form?.querySelector("[data-player-id-card-ocr-text]");
  const cloudConsent = form?.querySelector("[data-player-id-card-cloud-consent]");
  const hasConsent = consentAlreadyGranted || Boolean(cloudConsent?.checked);
  if (cloudConsent) cloudConsent.checked = false;
  if (!form || !file || !status) throw new Error("ไม่พบแบบฟอร์มหรือสถานะการอ่านบัตร");
  if (!hasConsent) {
    status.dataset.state = "warning";
    status.textContent = "ต้องติ๊กยินยอมส่งภาพไป Gemini API ก่อนเริ่มอ่านบัตร";
    throw new Error("กรุณายินยอมส่งภาพไป Gemini API ก่อนอ่านบัตร");
  }
  if (!file.type?.startsWith("image/")) {
    status.dataset.state = "error";
    status.textContent = "เลือกไฟล์รูปภาพบัตรประชาชน";
    throw new Error("เลือกไฟล์รูปภาพบัตรประชาชน");
  }
  if (file.size > 15 * 1024 * 1024) {
    status.dataset.state = "error";
    status.textContent = "ไฟล์รูปต้องมีขนาดไม่เกิน 15 MB";
    throw new Error("ไฟล์รูปต้องมีขนาดไม่เกิน 15 MB");
  }
  if (typeof createImageBitmap !== "function") {
    status.dataset.state = "error";
    status.textContent = "เบราว์เซอร์นี้ไม่รองรับการประมวลผลรูปบัตร";
    throw new Error("เบราว์เซอร์นี้ไม่รองรับการประมวลผลรูปบัตร");
  }

  if (debugPanel) {
    debugPanel.hidden = true;
    debugPanel.open = false;
  }
  if (debugText) debugText.textContent = "";
  const page = form.closest?.(".bulk-player-add-page");
  let saveButtons = [];
  if (page && typeof page.querySelectorAll === "function") {
    saveButtons = [...page.querySelectorAll("[data-bulk-player-header-save]")];
  } else if (typeof form.querySelectorAll === "function") {
    saveButtons = [...form.querySelectorAll('[type="submit"]')];
  } else {
    const submitButton = form.querySelector?.('[type="submit"]');
    if (submitButton) saveButtons = [submitButton];
  }
  const saveButtonStates = saveButtons.map((button) => ({
    button,
    text: button.textContent || "",
    disabled: Boolean(button.disabled)
  }));
  if (button) button.disabled = true;
  saveButtonStates.forEach(({ button }) => {
    button.disabled = true;
    button.textContent = "กำลังอ่านด้วย Gemini...";
  });

  let bitmap;
  status.dataset.state = "processing";
  status.textContent = "กำลังเตรียมภาพเพื่อส่งไปอ่านด้วย Gemini API...";
  try {
    bitmap = await createImageBitmap(file);
    status.textContent = "กำลังอ่านภาพด้วย Gemini API...";
    const result = await playerIdCardReadWithGemini(bitmap);
    const extracted = result.extracted;
    if (extracted.address && !playerIdCardAddressHasProvince(extracted.address)) {
      extracted.incompleteAddress = true;
      extracted.address = "";
    }

    const filled = applyPlayerIdCardValues(form, extracted);
    const availableCount = playerIdCardFieldCount(extracted);
    const foundLabels = [
      ["name", "คำนำหน้า/ชื่อ"], ["surname", "นามสกุล"], ["birthDate", "วันเกิด/อายุ"],
      ["nationalId", "เลขบัตร"], ["address", "ที่อยู่"]
    ].filter(([key]) => extracted[key]).map(([, label]) => label);
    const notes = ["โปรดตรวจทานทุกช่องกับบัตรจริงก่อนบันทึก"];
    if (extracted.correctedNationalId) notes.push("ระบบปรับตัวอักษรที่คล้ายตัวเลขในเลขบัตร โปรดตรวจสอบอีกครั้ง");
    if (extracted.invalidNationalId) notes.push("เลขบัตรไม่ผ่านการตรวจสอบ checksum จึงเว้นช่องไว้");
    if (!extracted.nationalId && extracted.partialNationalIdDigits) {
      notes.push(`อ่านเลขบัตรได้ ${extracted.partialNationalIdDigits}/13 หลัก จึงเว้นช่องไว้`);
    }
    if (extracted.incompleteAddress) notes.push("ยังยืนยันจังหวัดในที่อยู่ไม่ได้ จึงเว้นช่องไว้");
    if (availableCount < 5) notes.push("ช่องที่อ่านไม่พบหรือไม่ครบให้กรอกเอง");

    if (debugPanel && debugText) {
      debugText.textContent = result.text.slice(0, 10000);
      debugPanel.hidden = false;
    }
    status.dataset.state = "warning";
    status.textContent = availableCount
      ? `Gemini อ่านได้ ${availableCount}/5 · พบ ${foundLabels.join(", ")}${filled.length ? ` · เติม ${filled.length} ช่อง` : ""} · ${notes.join(" · ")}`
      : `Gemini ไม่พบข้อมูลที่เติมได้ · ${notes.join(" · ")}`;
    return { filledCount: filled.length, availableCount };
  } catch (error) {
    status.dataset.state = "error";
    status.textContent = `Gemini API อ่านไม่สำเร็จ · ${error?.message || "โปรดลองอีกครั้ง"}`;
    throw error;
  } finally {
    bitmap?.close?.();
    if (button) button.disabled = false;
    saveButtonStates.forEach(({ button, text, disabled }) => {
      button.disabled = disabled;
      button.textContent = text;
    });
  }
}