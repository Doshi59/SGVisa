import { escape as e, safeSource } from './shared.js';
import { knowledgeFields, result } from './client.js';

// Only hashes go into the public bundle. Drafts require an authenticated review query.
const screened = new Set([
  "3aebd1e2e7cb8f280e4241dbe37e4dfc5be7260b5432c64bc1b3bc0debf23ccc",
  "5eda4f89e974d05a77ddf72c2c1d44d8789872bcbd2d4f91d52614eed0746be8",
  "df013e832cd3958981c4c24cbee9a145e3cf1a5af56999f4d029c3f0a887c7f6",
  "d14877f2f39344ca9d23d55bcf8f6177617f1d2d015f3683e4730a7593e82b07",
  "e559911bafd7222b2720a42467c6052fe71c946a752af30cf34ad3f03b0ad729",
  "7299a7bd2b1ff3b16266fe12a277d7770b1aabf72e8b56154f4547677f337665",
  "1f09d9078b1c7c05954cf992162b1bce21ac333f5900d8aa810af5c35cb1774f",
  "ea5497512fa443a8f52e9a6d82b9f3af25c0fd923e3585fa812ab1d6627e1370",
  "7eab0acd7f5c8421d144af948f846ee963cd6d10f97cde4d00ab445b5ede6698",
  "d417f01d3bce846164fdcc7685dc607d84f0398d795333e65c50dc739b09eefe",
  "e0ac7a23c338c4b6d166e3e17b9edee9ba500e382992f538b84c1b2c51883112",
  "2c6bfadd7dfa12fb32e9c7d1be3a250c5a0c6d3d644369a04d20bea3d7488cce",
  "f84606799c09fd73ff1a3b83eedc986171d04ee6b2c91826c3e29b119bab99dd",
  "15b6d3b7e07ac6c2e7d53c4071329eba0bca26982c69d813317c69b6d75cb455",
  "92e240b2f7d27dac689745d2638b6a0be955be5c6bd82a606a497f1ff87a386d",
  "62ae0bc634e98fcd8a0adb4739f0567bbdd1fe477e429365fcda707d8d271abc",
  "ceb368e66e867a3bab906a237486f78e13b935c2409512679b8d6c2ae17082d4",
  "49aca9fe4d47289e854fa9b10b23621f2f825787c21f695d15433e296d05776a",
  "3b326b03edf4cf1dcb2a8876be563ee9e96a5b07d398c9b7af2c3834f4abba39",
  "077e8e54105ecae7e0a08eca16703a052cc497cf7cb95b9dbb6a6d535e21abb2",
  "818fc5a10d151ae9e64f40d1ee3710077f7c72b45a6e8a5b5fc56a494173a22c",
  "392eaaab4e72636159ad23f7b6e5e11673de85cb60c1c9c02c5a2e91a845510d",
  "d47f2d5e0535e1469e9234bdb925431f5f532f557827e1d0398a12e38e19cc33",
  "921d796abccc19882e414f682f266f7bbd29c4f83b2477ca0aec8ef4b2c0a1a8",
  "8ef2fc76cd847ef1533f8ffb49cac7989f8b833f1329f15305a5d03ba8d98a94",
  "0422dfa34d3c892f762fbfe6a1636cd4e110f59064b8d2433ecab30a16a620b8",
  "18ac487cdad4cce49d886c57ebb10a400596efb52ebd9a1b3b48e1b25be6ad5f",
  "81a994262bdbff84db5de196d18c2b3f4aca313c19765433119689769cef3524",
  "e751fd6f7ca3955dd1cfd170ac5beaa6550696b9b1e1f99dfbe6b1e75087ad44",
  "d5a42097e14d3c2aed392bef867a731923fe674f5314d646be22e9dfef839305",
  "f9562ff3fbb1bbf0a95e1a83666f18e0221c26fbd0e0c39a311d2a9d624a892c",
  "21844192b50b3257b23f8a52b604ed849d3b6891f80cc4205cd0f451539f223d",
  "465f6574de2d8f75b4295e759f87e431b812af3e0e8689a1cc071c717e4ddf55",
  "3067e91ec717ea07e73bf2b74d6c6a57f21838f2fc9af313feb20b4c335b77a8",
  "7e8d0bba7bcd8d6be9b98a177e8e1a4bcbed9a7f802c4314192d46002a09d7c2",
  "f210e2810c18c1ba5f6dae4bc2c82782ac92d6ecb0050bc7ad7bf2535e882eef",
  "08fcd8e30c6f08592e1353e0fd174c78ee8ddd91589c96497bd11eadb68bda78",
  "35fe84290e4c2087bd4802b01b78ca5d0f80b4250438048d4da145cd36318d86",
  "af24d51e290f24fdacd040cecdc163382f51cc20f4886721d02b5714d85d610c",
  "2fe3f58e7668c1de3b849f48f5f64887ad14a62875c8ddbe26f46ec060539a42",
  "8c0406876b9df80dceecf46aad3b0f146554f01159cdd0798366c6e624d49608",
  "4cba015ae4729ebf8aae5d39cfcc13f9092c2053393a10e4dea8d774002891c4",
  "6ce950bc52316a24fa4f4ed43839f1e1f723d12c2dd8993e2d544154137dc84b",
  "61d3c222208152525110b54e7af7839a67dfecc9fc0d0d01fe42181124ba9b65",
  "0999824378166c3774957aed2852221991eb13b8c303040c9b530e79f8a863f8",
  "f75794aac0776715011a362627f54be347d9ecc19e238323bdfea14633809357",
  "bdd50fa4c430b229abda00770abbaa498b226926dd83bb32fe8e8242c12ab01f",
  "9b1f96c2e61ae3b36e7f295aa7d2c17f2a9cd8151a052c353f48ece88126ffe4",
  "7eb688a7e21287590878afb06f530189b99d69c113576ff7370663ce82e1f603",
  "d82b0213110fa49582c6d263fea460cd70fac79703d8016dc947dbb1b6177be6",
  "aa1d372641a221388e331823bc3ddb9114958f2e02ccf2ad4f836ca8195c51f4",
  "fccd094cb4b65eb05fa22c73c15988e6f14e63c778dbc8d2b7129f1130ece244",
  "38b11e8a8087d87e82849d409dd4df6baf742c5504398ca0ccb6ae685a7af637",
  "7b40417e3c11a73bfcc45d35a1b505f1d8be70179200f2b2acabbe0072ba8390",
  "4017a0394e9a7858e9f97857fd80b41fda61ad6d43663b74ea788b6b6e94d08e",
  "115c5a0039f54e7cc895f6199cec8f6f963b581e3ba12541844fbe68b25631d2",
  "c8ef74dd4bddf926b773af4b8cfd9c84675e51c908a5a46c69044e74ba9e8762",
  "9d7746a9b4a4e0179e25033ba1b0f1d85590aa17d5ed7a56d882342b0657e811",
  "25e53bd34d5611b2276706de7b8bd5f88b066e0cfcd15ec1e8d25beae0659544",
  "6b5e36112934e267b92f6bafe6173648c7d11962dd6da2e77135a85ee1691258",
  "9364a168b56d73c02d94d8a0303af91cc689c857dd5cc8545bf3a3800e147343",
  "586118f8de7c268c659e525c8cb61e1a4b50ba9771c37154bcfc2f8bae9ad645",
  "15f580c1b8f91a529157ac7e01f419da38b3a084bad43c46ecdcc4ec08dc122f",
  "4226391a237d0f48a82cbbfac8daa7f16721aa19d4dcb39d1191febace795747",
  "4f4a794d515f5203273e961e2800153f0b215722f4ad10cfbd23eaa07ca5c4fd",
  "df9bfe333cd81f56061671e7205c6d60566703e5504c9902b95d04d294d2aa42",
  "b99f8a78478c473c37548a00677826d78b6730f55502d85a9f21abf548a398d6",
  "578e5c695eb536ad2e8d51b3e6135bd4d1c4a4341cbf28fe696114361cb0873a",
  "13d63fae9d3374814b05ea8e27446d0a8c986eac1698c16b4283f5ac019d6f24",
  "cd300d782fa4d26f7fd36434b65dbb6ba6b0d2d89199eefba1458c7c98c7a9ed",
  "678d757bc5e25d7d29d4a1fdb4ba4d4bd4c78d98660d7b63852fbddbf775902a",
  "a2e6e202e1105bbdcc9f784558ea50c6efc6a956d13d640c19c2d51519d74af4",
  "350fb8ec18e3aa3ac16356164ba6311b6467be8aa5be9200c21837eb096915db",
  "5be30dc68bbc9a69fb3a236d61b7d01e7c84c3751b47118bc8f55856a19b1716",
  "d58deb039762e1d800f90e64453a1fa7544ce2edca9385dc109a2cc981386262",
  "e883f66d85fac3794b2ae6c8292b8665d6d1ad93ced820de628ad8646d82f7a1",
  "c42e85952d17ee5fbabd2764909489d40887978ebf7f3a1e714385d5b617bce5",
  "bc78d8f4e499d0a4d66fd49e8859b44b8003bc96fa214d8b7ac4a5b662d19516",
  "790868b8209c32f2bd3cd37d92b9fe1f09e64bfe2a36bd8aea28b0fd84105e3c",
  "a45c38dc194d5392027eb603a5c6a943f5c306e9f634ef0d25ec417a8a627ff9",
  "0c636e2a42e46256f277505281fcdb1ea945b745f4e92642381d7b9afe21857e",
  "b6e593679c00659c6a3f8681a254d487fa4cd3d65c00eba789c0b44b8830cd21",
  "9a1b1be57e7f42b7e4e8dbfe073e220360d569733aabdce1dc80bfa49522dc2d",
  "d8004454caaa93d74b2136862ac909f4e8a0f3fa0c16d8169438058d8177b210",
  "34a3a3c517a456373a7f17b6530dc19daba804ca1ca23814357c35ff578b7387",
  "75185dbe9e8f278de4f77d43f65aa45348f5b4bc16eb8a6de33f148113c7033d",
  "992cbb7baa71eba36382ac46cd038e3b1f653fdd20ee2cf6c4e5ca3bec76c93b",
  "e28e7c44d26fa1c1b446f2ff990977233a16b3cdbb29880c605dd19cdf1e4741",
  "ec1124d86854735594cbc2cba180d5424637f61a8cdb4299c107ff0e7b394556",
  "90816d3188472efee2331ec35fe405078e22e376359a22704fb72e135f8e7004",
  "97796c2727bf40654160251e194e075b59a4cb96e96472a08dfc4e292d4ced3b",
  "227aea276273675341d31a15d6c1be3d4cb000c269a677fd4c02e3ae72e6f152",
  "f97e5943cb19f53d74ec875c5c598b38f789efb694a2f194412f491fb007f7e4",
  "1e4d7de222e8c7d6ebcf34cc4287037d10e622dc42770017d71cafaf5444941d",
  "df066e0201b897e70768d651926bd0bf7c9b763e90b1877cb907631c294ca07f",
  "b6684a6a9573fb636f1010f66cf31965da241d47b14e2bb38236ec52dc41abf6",
  "d42a16046c0cbead3aa39d45d7c8c40e3f8a1934c633ed9b3c248154c04e5363",
  "b6801488b514fbe7a31132025d63df8d5679d75ab654a7e5e8f30a38908fb32d",
  "ef265f523022d81db34a5b43b23dfc192052c47f0f4f995a639b9b2aa469e36c",
  "2cc5fde011ad88ef5b4f869d658e8b839e33a9e73d48f314fdba639a846478d8",
  "92567220b711031caabfb3678bd03a5c1237a6f5b0605cee000cdbb7440dc9bb",
  "5a0fa8db8344330b8e6c82b388af8d45bc9217fa23f881716f2d562a20a6bbeb",
  "96a5a0defc9582d71585c3695b7e53782a9f813fc28035cd33355b40763129c1",
  "80e85cdb83f58c46beac9bd28e70f971bcc7858b36d4cbc26b519265cb6f0b73",
  "6a65f117549caf3838688b95c79721e913d063d068fb6867d3f1bd41b64d641c",
  "460bad2e3492558ffa94dd59f8808d5309591fc349e67362694b9c5f1c72de7f",
  "70b22af052cedae675f21d6ed9752c68f04f425a803c826a64708abd5ff6ee07",
  "55a8e056e5089edc84918827b17fffb0e0eb84adec336dcaaf6c80a2e065c3ba",
  "82f44ee1a6ef59aecc4cd256c20c40d5ed33df4e9f8363816018a5bbab42d650",
  "5df528253eb53edad547805833ba4c23b94a472e269a068d2fa60af4c5c77c01",
  "31703edb2fa0d9c4fce02bbc852bab9a576e343261a70484225f02730f03198b",
  "5910a364ad5a284444fa89676cb0c8d8db8eec77ce07d6f3b1b5d1f75fbcd983",
  "5967a23ffae271775759fd732aa5a00b95d78e6a3e0dde35f830247cf6756bae",
  "d3137f8de4222c974c4f5a9b6ae04f5e57806f2481676d378bb73da8b4eaa3ee",
  "911f4534a80c9033295c1f9c062a7542fa7e45fe9b1fa168732ba93a81e5e837",
  "30efbd0e2303f7c34167006e255f79eb0275fea2c27247dfbe1ba9a9f8f96dc7",
  "9172419f0f8319ef08475d584329480e6dbf864dd4ecc9d0c658a43b18e7f074",
  "af88c3f9871b044600791fb14207b58cc5ad6e03b88d57650d60f6b56e45a2d9",
  "3ad8fe241908db1a4cc2286d070f6e00f40641da34854c7d762b667862b4c6c7",
  "8d979fc1a9af9fb8bdfe75fb61c8c1975ab53beb0532e420275f80ea303941be",
  "7f58d7c0b56cedb377d127d65bd269d08ac4e96baec8b83b2a361bfd32d2644d",
  "a9ec0c86b3f1aba4d0320bd4f08bc489dd6065b5a5e3b510c497810c5ad7360d",
  "b58f3357c4d84f66cefa5994490f898c17712b732f5643ae000a9d9f085bdaa6",
  "1685d03c927241a04f1e1b0ecd42c3acbec12800f2a0cb45e7dcb0b850a53a51",
  "ba63db0cbfda4597e2d6c3db83edfc45ac094ca31e977f373fab24992abc967f",
  "8ea2a422680ef964e293f4cd5f50b515068c9b8d88a00fde648b387faa93f259",
  "520f40685d1e4123f7d89afbae123fb841a51d7c4e0cf918c6aad8448dd3db48",
  "8a5c2a026c699368216024e74e0963bd815cd8359c0e8076d4d11dc0e00130aa",
  "09caf39823ed09a326412797b84903a436621a01e33788b558af011712f2dfd5",
  "52d208d679ea2ded49792aaff9b4e122dbe15b934e67f069aeff6c7a7ec57181",
  "a6e90309f86df3c891c8b3197c05c432477ba8435586d760ef5851ed0532c5b9",
  "ea12a48b50a251cd742f78718684e9199204e0cd149e1bff74dc8ee3c7e8fe99",
  "3825a21db7ade1faf975c0c8248aece16b38d7a1ebbf44d781a90ed5dcbf8c40",
  "a510f3b532d824e6a8dadc26cd69a3e05fa109aac949dd1c4e4d03602f21376f",
  "4ae6fd3efad3078b8be72e21091df2e1438a3c8d1a38febc1d8dd6c57a32cb63",
  "5c9e5d990bffd6288f8038106a22b579122d4d5b9b22c2fb3618bb4ef87d3021",
  "5440c5b43510649fbfcd4f9438eba128ebd70f3d72c406cf4c48d75aea124764",
  "77e7ac55166799d62fc460a6648712986aa6e449910f7fa958c0a03cff7f4a69",
  "175b75b1577eb680462e632fa2db9a8fa0c3f183765c6ba9b26faebad1cecbce",
  "55b0df0de28ef8eb602052b13340280410976f2e3ed239e3c78fc99805f3b28a",
  "662964dfa5db4b09d28d31f00b589a59550d9ed95403703036ef9ae9d8d6f43b",
  "553f922a38e355525299b3ae6f6c84c8f30113e045dd1a38bc45daaa496e921f",
  "e4b127f7c1203e2bfa2b0596d1ee4943b8f9d0d36d605d6c9e41c3fa0b4eb037",
  "da48e4cbe338345d0cf9bded8fff43edfc5607515c91ab4c92d3f34169de723c",
  "1e61ff57094c79a26fa4c6aefeee37cca5e119f3a1cbdd13f858904c8359170a",
  "8e4a82f0c967b30bae98fcfe47ba88696c5bfb95ec1272fced9449c32de47631",
  "261a78bca9137e9be6e529e8ea6a10337f8c76e445cc421e49c32dd2a7ca7077",
  "bd0431e36ed98e4dac05f4c207a70cfa338073881b0deeb5fe0f0b511557ea00",
  "c737690a960546ec786669f4e6800ce5ad4a8be20f2455dd5476b339e2287539",
  "a9f61adc7a1e55c2fdb2c0897be76791e3a2706b8df8ab17b0cf2a9dd51c0dd5",
  "dbd8b1d4b1ab9a6b48e6ccd66dbe0efb00c834c99157ac7b882735769033bfc5",
  "7b0f8ddffaf0ca5ae32d3ed20db1a30c605e8cbcf3656256c9e9353a959ae910",
  "7c207ed7b0e58bd806a8102750588394682f726540cb89e3e1668e9e52a75853",
  "5085af3087df5b5c72b4445370a1326fce518a2fa9761ce65e6197701522462f",
  "ad2537c9374128df64b9ae7fbda207fff445e161560db90a654a8f287ccfe436",
  "3a5caee724260ff3b13745c617b5f9461b83ba980aaa44515b6f0436343556bc",
  "19afbe004092e8eed595a697271859c16c1e3c4aa2231385779ea87acb8d8791",
  "35fb7e35b2762963ec9d0ecd66378ee5c6b3eed7e1ffca79d21826d61e9b1263",
  "15013d5a7d1e7e46fdbff6edac6d8954e3950c752f3ab6dfb2a5ccf2bb601d5c",
  "b93eb6ef888eb88e05eaa5d50e7d7d438457ebce8c8d83447e500e8519b16779",
  "1f6fc885094ccaa0ef57fd22f83118c66bbfac06e12f12bc846b777ba65f4c4e",
  "6bcf616cb78f553e7439a8cff54953b018acb5fd792f99cdbd1a39e8f9d6cc79",
  "a4505f7f7146540639f1739d44a71f794b5a8e2568ff7ca85c485e05c92dfc2c",
  "af1e1eba9b06396378fe0d205bbb6349fddfef013a473162680983ce84976ad4",
  "7baab65b3c04bb7875743fe8bee19df0b194dd0c5bd08b248f619d3f94eaa0bc",
  "f5790ea8e38ec2800459dc3f4339a6f81246b13cac072e8aa05e29d80a57e838",
  "8ee9fa78dede9f20d4353d0941e9a8477a63ca6d822715eac60c9cf9d50c4694",
  "407d6879170f28d335ecab6ec2d71a462768947d8f3499a6a1911c026049a3bd",
  "15666aebcd5882add699eaa891e528ee327718bd549aaae62f48e3e6b2986d21",
  "a89c0c83c82e064a29e8fc994973e172e8cfe6ffa8d808e26fb7203b52a3172d",
  "a956c271ae1c8a446c1cb9c372a6b6c1d12d3ee9906caf696d2a55a80a2c63c7",
  "778d0d0314da47ec946f7312f6bb0239d9381e49aaa192582a4448eedf71d256",
  "5325d93ee0f7b69e34940181431d7ae18c627194575d53f54d268cc434c1fdac",
  "b83fe70a738a9e91c5814e68ed6ecc1b158b5bce93fed3d167c301d2bae0fcdb",
  "5139eb7f7adf02816562b1cdaec334801f28376791c8b187b09fc857e93e4339",
  "952e0fb62051314ac9b40679de1eaed4fd6cbdec1fab89a154bce4e7143738d6"
]);

async function matches(row) {
  const age = Date.now() - Date.parse(row.checked_on);
  if (row.status !== 'review' || !safeSource(row.source_url) || !(age >= 0 && age < 31 * 864e5)) return false;
  const fields = [row.id, row.country_code, row.module, row.purpose, row.title,
    row.content, row.source_url, row.nationality, row.checked_on];
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return screened.has(Array.from(digest, b => b.toString(16).padStart(2, '0')).join(''));
}

export function bindReview(panel, db) {
  if (!panel || !db) return;
  const open = panel.querySelector('button');
  const status = panel.querySelector('p');
  const list = panel.querySelector('div');
  open.onclick = async () => {
    open.disabled = true;
    list.replaceChildren();
    status.textContent = 'Checking current draft versions…';
    try {
      const rows = await result(db.from('knowledge').select(knowledgeFields + ',nationality')
        .eq('status', 'review').order('country_code').order('id').range(0, 999));
      const eligible = await Promise.all(rows.map(matches));
      const drafts = rows.filter((_, i) => eligible[i]);
      status.textContent = drafts.length + ' unchanged candidates from 14 December 2026. Verify each source and select only accurate guidance for Indian travellers.';
      if (!drafts.length) return;
      list.innerHTML = '<button type="button" data-select>Select all source-screened records</button>' + drafts.map((r, i) => '<article class="panel"><h3>' + e(r.country_code + ' · ' + r.title) +
        '</h3><p>' + e(r.purpose + ' · ' + r.module) + '</p><p>' + e(r.content) +
        '</p><a target="_blank" rel="noreferrer" href="' + e(safeSource(r.source_url)) +
        '">Check official source</a><label><input type="checkbox" value="' + i +
        '"> I verified this guidance</label></article>').join('') +
        '<button type="button" class="primary" disabled>Publish selected</button><p role="status"></p>';
      const publish = list.querySelector('button.primary');
      const select = list.querySelector('[data-select]');
      let confirming = false;
      select.onclick = () => {
        const boxes = list.querySelectorAll('input');
        const value = selected().length < boxes.length;
        boxes.forEach(box => { box.checked = value; });
        list.onchange();
      };
      const progress = list.querySelector('[role=status]');
      const selected = () => [...list.querySelectorAll('input:checked')];
      list.onchange = () => {
        confirming = false;
        progress.textContent = '';
        select.textContent = selected().length === list.querySelectorAll('input').length
          ? 'Clear selection' : 'Select all source-screened records';
        publish.disabled = !selected().length;
        publish.textContent = 'Publish selected (' + selected().length + ')';
      };
      publish.onclick = async () => {
        const batch = selected();
        if (!batch.length) return;
        if (!confirming) {
          confirming = true;
          progress.textContent = 'This makes the selected guidance public. Change the selection to cancel.';
          publish.textContent = 'Confirm publication of ' + batch.length + ' records';
          return;
        }
        select.disabled = true;
        open.disabled = publish.disabled = true;
        list.querySelectorAll('input').forEach(box => { box.disabled = true; });
        let done = 0;
        try {
          for (const box of batch) {
            if (!panel.isConnected) throw new Error();
            const id = drafts[box.value].id;
            const row = await result(db.from('knowledge').select(knowledgeFields + ',nationality').eq('id', id).single());
            if (!await matches(row)) throw new Error();
            await result(db.rpc('hub_review_knowledge', { p_id: id, p_publish: true }));
            box.closest('article').remove();
            progress.textContent = 'Published ' + (++done) + ' of ' + batch.length + '.';
          }
          location.reload();
        } catch {
          progress.textContent = 'Confirmed ' + done + ' publications. Refresh to check the remaining drafts before retrying.';
          open.disabled = false;
        }
      };
    } catch {
      status.textContent = 'Could not check drafts. Refresh and check your owner sign-in.';
    } finally {
      open.disabled = false;
    }
  };
}
