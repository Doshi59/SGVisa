import { escape as e, safeSource } from './shared.js';
import { knowledgeFields, result } from './client.js';

// Only hashes go into the public bundle. Drafts require an authenticated review query.
const screened = new Set([
  "c21eb76d51a4472f6e5f75cd8547161f195eca5ab2dffa3546a7ab4c2044f63b",
  "d14877f2f39344ca9d23d55bcf8f6177617f1d2d015f3683e4730a7593e82b07",
  "c2caf0eae4d6a2ab79781779fd0f069e6c71cdebb40e75bf0bf4489ed2212839",
  "1f09d9078b1c7c05954cf992162b1bce21ac333f5900d8aa810af5c35cb1774f",
  "ea5497512fa443a8f52e9a6d82b9f3af25c0fd923e3585fa812ab1d6627e1370",
  "05c2a9d00fb8b432d9d54313874496c677c8e3cb3fa6c693bc3e5488b1b9e3d9",
  "e0ac7a23c338c4b6d166e3e17b9edee9ba500e382992f538b84c1b2c51883112",
  "cf90051e2274161ff051b74e0b9a23d41b09572c0a25de3b8ed1458205d964a4",
  "f84606799c09fd73ff1a3b83eedc986171d04ee6b2c91826c3e29b119bab99dd",
  "15b6d3b7e07ac6c2e7d53c4071329eba0bca26982c69d813317c69b6d75cb455",
  "92e240b2f7d27dac689745d2638b6a0be955be5c6bd82a606a497f1ff87a386d",
  "e55202bd4f8b7d23ddad4d4d16c9bcb5c52987e20c24ca04bfa787b099b87a4c",
  "077e8e54105ecae7e0a08eca16703a052cc497cf7cb95b9dbb6a6d535e21abb2",
  "818fc5a10d151ae9e64f40d1ee3710077f7c72b45a6e8a5b5fc56a494173a22c",
  "8080128bdb5b27d6e0a208e64348160f1415c8a1da57d65bd66df41a17a6d2bf",
  "d47f2d5e0535e1469e9234bdb925431f5f532f557827e1d0398a12e38e19cc33",
  "921d796abccc19882e414f682f266f7bbd29c4f83b2477ca0aec8ef4b2c0a1a8",
  "8ef2fc76cd847ef1533f8ffb49cac7989f8b833f1329f15305a5d03ba8d98a94",
  "0422dfa34d3c892f762fbfe6a1636cd4e110f59064b8d2433ecab30a16a620b8",
  "18ac487cdad4cce49d886c57ebb10a400596efb52ebd9a1b3b48e1b25be6ad5f",
  "81a994262bdbff84db5de196d18c2b3f4aca313c19765433119689769cef3524",
  "d5a42097e14d3c2aed392bef867a731923fe674f5314d646be22e9dfef839305",
  "f9562ff3fbb1bbf0a95e1a83666f18e0221c26fbd0e0c39a311d2a9d624a892c",
  "21844192b50b3257b23f8a52b604ed849d3b6891f80cc4205cd0f451539f223d",
  "529d90f4c5c8325cf9a0d182709c83f80f526751b26201d367e952b19fe90c5a",
  "62c8b36c3cf8a0dd00f5ccf5d53e23a9927dced6e11116f9e4d8228ec3e3e6c4",
  "7e8d0bba7bcd8d6be9b98a177e8e1a4bcbed9a7f802c4314192d46002a09d7c2",
  "f210e2810c18c1ba5f6dae4bc2c82782ac92d6ecb0050bc7ad7bf2535e882eef",
  "35fe84290e4c2087bd4802b01b78ca5d0f80b4250438048d4da145cd36318d86",
  "37cb247be21cea0666e0e0a1cbab1dcde48ce1bec0ed5773a24aeafce788dec4",
  "4cba015ae4729ebf8aae5d39cfcc13f9092c2053393a10e4dea8d774002891c4",
  "6ce950bc52316a24fa4f4ed43839f1e1f723d12c2dd8993e2d544154137dc84b",
  "9b1f96c2e61ae3b36e7f295aa7d2c17f2a9cd8151a052c353f48ece88126ffe4",
  "7eb688a7e21287590878afb06f530189b99d69c113576ff7370663ce82e1f603",
  "d82b0213110fa49582c6d263fea460cd70fac79703d8016dc947dbb1b6177be6",
  "7b40417e3c11a73bfcc45d35a1b505f1d8be70179200f2b2acabbe0072ba8390",
  "4017a0394e9a7858e9f97857fd80b41fda61ad6d43663b74ea788b6b6e94d08e",
  "c8ef74dd4bddf926b773af4b8cfd9c84675e51c908a5a46c69044e74ba9e8762",
  "9d7746a9b4a4e0179e25033ba1b0f1d85590aa17d5ed7a56d882342b0657e811",
  "9364a168b56d73c02d94d8a0303af91cc689c857dd5cc8545bf3a3800e147343",
  "4226391a237d0f48a82cbbfac8daa7f16721aa19d4dcb39d1191febace795747",
  "655be402a222f199d9a8caeff9cec5e4a46e1d7b2507ddc4581676dc79527db6",
  "b99f8a78478c473c37548a00677826d78b6730f55502d85a9f21abf548a398d6",
  "578e5c695eb536ad2e8d51b3e6135bd4d1c4a4341cbf28fe696114361cb0873a",
  "13d63fae9d3374814b05ea8e27446d0a8c986eac1698c16b4283f5ac019d6f24",
  "1858a88c6639582acb32bbaa051fa53234badaac3be86d7dd338fae79cb11576",
  "a2e6e202e1105bbdcc9f784558ea50c6efc6a956d13d640c19c2d51519d74af4",
  "350fb8ec18e3aa3ac16356164ba6311b6467be8aa5be9200c21837eb096915db",
  "e883f66d85fac3794b2ae6c8292b8665d6d1ad93ced820de628ad8646d82f7a1",
  "c42e85952d17ee5fbabd2764909489d40887978ebf7f3a1e714385d5b617bce5",
  "bc78d8f4e499d0a4d66fd49e8859b44b8003bc96fa214d8b7ac4a5b662d19516",
  "33fd3b2c73132d1a6f614736cbab286c3706359e78cb609239dbb28c43c1c9e5",
  "0c636e2a42e46256f277505281fcdb1ea945b745f4e92642381d7b9afe21857e",
  "d647f79be712fcefbb1feed26b89bf62080ac3f64d10d32e5f4a620cd8b8badd",
  "9a1b1be57e7f42b7e4e8dbfe073e220360d569733aabdce1dc80bfa49522dc2d",
  "992cbb7baa71eba36382ac46cd038e3b1f653fdd20ee2cf6c4e5ca3bec76c93b",
  "bdc2970423a94a78970b6b011a44f7effcc8551a9090c015191a52b2bc505e09",
  "d25d34cc9f8161474b8da6ddc258ce8234366ad84c6c7075a6ff9ba272681637",
  "eb039eec2efa4c4d0bddffd9932378d1c1b1d39372228d94677fa146c2270fd3",
  "9cbc0f9abe262ff6486cbbacf7453999087e5bfc94328b587b73d61fbd1622ea",
  "227aea276273675341d31a15d6c1be3d4cb000c269a677fd4c02e3ae72e6f152",
  "f97e5943cb19f53d74ec875c5c598b38f789efb694a2f194412f491fb007f7e4",
  "9a2b4c6b1aa59b630e13d02547729665bf87987a16b14bdc3cbfd50998893bd7",
  "b6684a6a9573fb636f1010f66cf31965da241d47b14e2bb38236ec52dc41abf6",
  "d42a16046c0cbead3aa39d45d7c8c40e3f8a1934c633ed9b3c248154c04e5363",
  "5f48fa1c020092a299b0b715808919a25d50c829357a910e5eed3843f3539cae",
  "ef265f523022d81db34a5b43b23dfc192052c47f0f4f995a639b9b2aa469e36c",
  "2cc5fde011ad88ef5b4f869d658e8b839e33a9e73d48f314fdba639a846478d8",
  "21836bcfbedf4ab6255ccf5ca99be2046c2c1daa2ba1d06737913aee498f6933",
  "9e44e6c8c6fc3fb5d4a9e24618d5edc2d35bb76bf238e006481b5bba2f57cd3e",
  "80e85cdb83f58c46beac9bd28e70f971bcc7858b36d4cbc26b519265cb6f0b73",
  "6a65f117549caf3838688b95c79721e913d063d068fb6867d3f1bd41b64d641c",
  "460bad2e3492558ffa94dd59f8808d5309591fc349e67362694b9c5f1c72de7f",
  "70b22af052cedae675f21d6ed9752c68f04f425a803c826a64708abd5ff6ee07",
  "82f44ee1a6ef59aecc4cd256c20c40d5ed33df4e9f8363816018a5bbab42d650",
  "ca732d479eeff3c3100399793c3ef579400b74844ea61f404a1e177d0c9160db",
  "5967a23ffae271775759fd732aa5a00b95d78e6a3e0dde35f830247cf6756bae",
  "d3137f8de4222c974c4f5a9b6ae04f5e57806f2481676d378bb73da8b4eaa3ee",
  "911f4534a80c9033295c1f9c062a7542fa7e45fe9b1fa168732ba93a81e5e837",
  "30efbd0e2303f7c34167006e255f79eb0275fea2c27247dfbe1ba9a9f8f96dc7",
  "9172419f0f8319ef08475d584329480e6dbf864dd4ecc9d0c658a43b18e7f074",
  "af88c3f9871b044600791fb14207b58cc5ad6e03b88d57650d60f6b56e45a2d9",
  "3ad8fe241908db1a4cc2286d070f6e00f40641da34854c7d762b667862b4c6c7",
  "a9ec0c86b3f1aba4d0320bd4f08bc489dd6065b5a5e3b510c497810c5ad7360d",
  "69e290ca7ee3d4fba79c142beb97ca52fe7b4cd472753ec9f809f1c22c8ac853",
  "0772672fc050ac1793aaa3ee9ca1524581b4a8918a41ebcef5796f12f36d1eab",
  "8ea2a422680ef964e293f4cd5f50b515068c9b8d88a00fde648b387faa93f259",
  "520f40685d1e4123f7d89afbae123fb841a51d7c4e0cf918c6aad8448dd3db48",
  "8a5c2a026c699368216024e74e0963bd815cd8359c0e8076d4d11dc0e00130aa",
  "055062dd8a74dba10901b72ca5117d54ec578d9554aa3266843fdf4b0422bd05",
  "52d208d679ea2ded49792aaff9b4e122dbe15b934e67f069aeff6c7a7ec57181",
  "1bd7daa5851311afecafb081bab811afeccac514533bd309d5ab6a41af086b51",
  "ea12a48b50a251cd742f78718684e9199204e0cd149e1bff74dc8ee3c7e8fe99",
  "3825a21db7ade1faf975c0c8248aece16b38d7a1ebbf44d781a90ed5dcbf8c40",
  "a510f3b532d824e6a8dadc26cd69a3e05fa109aac949dd1c4e4d03602f21376f",
  "5c9e5d990bffd6288f8038106a22b579122d4d5b9b22c2fb3618bb4ef87d3021",
  "5440c5b43510649fbfcd4f9438eba128ebd70f3d72c406cf4c48d75aea124764",
  "553f922a38e355525299b3ae6f6c84c8f30113e045dd1a38bc45daaa496e921f",
  "1e61ff57094c79a26fa4c6aefeee37cca5e119f3a1cbdd13f858904c8359170a",
  "94a491eab9afd0ffeebf225a8532c9c2f1ae9f217f58a2259621e60304795509",
  "261a78bca9137e9be6e529e8ea6a10337f8c76e445cc421e49c32dd2a7ca7077",
  "bd0431e36ed98e4dac05f4c207a70cfa338073881b0deeb5fe0f0b511557ea00",
  "0a7176535f27ceb97a9029869534a060b15c2ccc94f638fd88f9a2adb42b5b03",
  "7b0f8ddffaf0ca5ae32d3ed20db1a30c605e8cbcf3656256c9e9353a959ae910",
  "7c207ed7b0e58bd806a8102750588394682f726540cb89e3e1668e9e52a75853",
  "3a5caee724260ff3b13745c617b5f9461b83ba980aaa44515b6f0436343556bc",
  "74ea28f7f2629b5ce034136ddad2062c92e9b0de505b56a591dd10b11c462484",
  "15013d5a7d1e7e46fdbff6edac6d8954e3950c752f3ab6dfb2a5ccf2bb601d5c",
  "b93eb6ef888eb88e05eaa5d50e7d7d438457ebce8c8d83447e500e8519b16779",
  "1f6fc885094ccaa0ef57fd22f83118c66bbfac06e12f12bc846b777ba65f4c4e",
  "6bcf616cb78f553e7439a8cff54953b018acb5fd792f99cdbd1a39e8f9d6cc79",
  "af1e1eba9b06396378fe0d205bbb6349fddfef013a473162680983ce84976ad4",
  "7baab65b3c04bb7875743fe8bee19df0b194dd0c5bd08b248f619d3f94eaa0bc"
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
      list.innerHTML = drafts.map((r, i) => '<article class="panel"><h3>' + e(r.country_code + ' · ' + r.title) +
        '</h3><p>' + e(r.purpose + ' · ' + r.module) + '</p><p>' + e(r.content) +
        '</p><a target="_blank" rel="noreferrer" href="' + e(safeSource(r.source_url)) +
        '">Check official source</a><label><input type="checkbox" value="' + i +
        '"> I verified this guidance</label></article>').join('') +
        '<button type="button" class="primary" disabled>Publish selected</button><p role="status"></p>';
      const publish = list.querySelector('button');
      const progress = list.querySelector('[role=status]');
      const selected = () => [...list.querySelectorAll('input:checked')];
      list.onchange = () => {
        publish.disabled = !selected().length;
        publish.textContent = 'Publish selected (' + selected().length + ')';
      };
      publish.onclick = async () => {
        const batch = selected();
        if (!batch.length || !confirm('Publish ' + batch.length + ' verified records publicly?')) return;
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
