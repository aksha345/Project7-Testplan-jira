const baseUrl = "https://akshathavenkatramana12.atlassian.net";
const email = "akshathavenkatramana12@gmail.com";
const token = "ATATT3xFfGF0cDKVf0WLpmN4pVqIB_bthrIrlmPYtX1sXo3y1ni8epnaBaIiX9tH87f97DDbOP10jzmhFeiwb6Jvb7dR4weJWVDAgZtB6vQE_nCvzJfhpFtzso8jBodbtmItvpTfcl890-ZQQAr04zTXlZd_3QjKoQTCuwxdElN-NDVdF8cpsB8=5A672F63";

const auth = Buffer.from(`${email}:${token}`).toString('base64');

async function testJira() {
  try {
    const res = await fetch(`${baseUrl}/rest/api/3/myself`, {
      headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
    });
    console.log("Status:", res.status);
    const text = await res.text();
    console.log("Response:", text.substring(0, 200));
  } catch (e) {
    console.error("Error:", e);
  }
}

testJira();
