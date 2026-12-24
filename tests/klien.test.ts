import assert from "node:assert/strict";
import test from "node:test";
import { kunciKlien, saranKode } from "../lib/klien.ts";

test("nama klien yang sama dikenali walau beda penulisan", () => {
  assert.equal(kunciKlien("PT. Garmen  Cikarang"), kunciKlien("pt garmen cikarang"));
  assert.notEqual(kunciKlien("PT Garmen Cikarang"), kunciKlien("PT Garmen Bandung"));
});

test("saran kode klien selalu lolos aturan kode", () => {
  for (const n of ["PT. Siemens Energy Indonesia", "PLN", "CV Maju", "PT Garmen Cikarang", "Budi"]) assert.match(saranKode(n), /^[A-Z0-9]{2,10}$/, n);
});
