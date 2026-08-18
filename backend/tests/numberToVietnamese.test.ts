import { numberToVietnamese } from "../src/utils/numberToVietnamese";

test("0 đồng", () => {
  expect(numberToVietnamese(0)).toMatch(/không/i);
});

test("3500", () => {
  expect(numberToVietnamese(3500).toLowerCase()).toContain("ba nghìn");
  expect(numberToVietnamese(3500).toLowerCase()).toContain("năm trăm");
});

test("1250000", () => {
  const text = numberToVietnamese(1250000).toLowerCase();
  expect(text).toContain("một triệu");
  expect(text).toContain("hai trăm năm mươi nghìn");
});
