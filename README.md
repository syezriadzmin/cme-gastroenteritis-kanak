# CME Dalam Talian: Pendidikan Kesihatan Berkaitan Penyakit Gastroenteritis Akut Dalam Kalangan Kanak-Kanak

Portal CME untuk jururawat Klinik Kesihatan (KIA): pendaftaran nama dan klinik, 5 video animasi yang tidak boleh dilangkau, dan kuiz 10 soalan. Laman dihoskan oleh GitHub Pages; pendaftaran dan markah direkod ke Google Sheet melalui Google Apps Script (`Code.gs`).

## Sambungkan ke Google Sheet
1. Buka https://sheets.new > Extensions > Apps Script. Tampal `Code.gs`, Save.
2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy dan Authorize.
3. Salin Web app URL (`.../exec`) dan tampal ke `const SCRIPT_URL` dalam `index.html`.

Portal: https://syezriadzmin.github.io/cme-gastroenteritis-kanak/

Tab **Pendaftaran** dan **Keputusan** dicipta secara automatik. Markah dikira semula di pelayan menggunakan `ANSWER_KEY` dalam `Code.gs`, yang mesti sepadan dengan `QUIZ` dalam `index.html`.
