import json, shutil, tempfile, unittest
from pathlib import Path
from collect_feedback import collect, ROOT

class Collection(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.root = Path(d.name)
        shutil.copyfile(ROOT/'anchors.json', self.root/'anchors.json')
        inbox = self.root/'feedback/submissions'
        inbox.mkdir(parents=True)
        self.file = inbox / ('b'*24 + '.json')
        self.record = {"schema":"stc-feedback/v1","presentation":"stc-system-design",
            "anchor":{"type":"slide","id":"s02"},"text":"Keep the EC2 box literal: <note>.", "consent":True}

    def write(self):
        self.file.write_text(json.dumps(self.record))

    def test_slide(self):
        self.write()
        result=json.loads(collect(self.root))['comments']
        self.assertEqual(result, [{"id":"b"*24,**self.record}])

    def test_transition(self):
        self.record['anchor']={"type":"transition","id":"s02--s03"}
        self.write()
        self.assertEqual(json.loads(collect(self.root))['comments'][0]['anchor'],self.record["anchor"])

    def test_document_namespace(self):
        catalog = json.loads((self.root/'anchors.json').read_text())
        doc = catalog['document']
        self.assertEqual(len(doc['slides']), 4)
        self.assertTrue(set(catalog['slides']).isdisjoint(doc['slides']))
        self.assertEqual(set(doc['transitions']), {
            a + '--' + b for a in doc['slides'] for b in doc['slides'] if a != b
        })
        for kind in ('slide', 'transition'):
            for target in doc[kind+'s']:
                self.record['anchor'] = {'type':kind, 'id':target}
                self.write()
                row = json.loads(collect(self.root))['comments'][0]
                self.assertEqual(row['anchor'], self.record['anchor'])
        for invalid in ('s05--doc-draft', 'doc-intake--doc-intake', 'doc-gate--s01'):
            self.record['anchor'] = {'type':'transition', 'id':invalid}
            self.write()
            with self.assertRaises(ValueError):
                collect(self.root)

    def test_paragraphs(self):
        path = self.root/'anchors.json'
        catalog = json.loads(path.read_text())
        ids = catalog['paragraphs']
        for target in ids:
            self.record['anchor'] = {'type':'paragraph', 'id':target}
            self.write()
            self.assertEqual(json.loads(collect(self.root))['comments'][0]['anchor'], self.record['anchor'])
        for kind, target in [('paragraph','doc-intake'), ('paragraph','p-unknown'),
                             ('slide',ids[0]), ('paragraph','#'+ids[0])]:
            self.record['anchor'] = {'type':kind, 'id':target}
            self.write()
            with self.assertRaises(ValueError):
                collect(self.root)
        self.file.unlink()
        for extra in [ids[0], 'bad id', 42]:
            path.write_text(json.dumps(dict(catalog, paragraphs=ids+[extra])))
            with self.assertRaisesRegex(ValueError, 'paragraph catalog'):
                collect(self.root)

    def test_out_of_catalog(self):
        self.record['anchor']={"type":"transition","id":"s02--s02"}
        self.write()
        with self.assertRaisesRegex(ValueError,"invalid presentation"):
            collect(self.root)

    def test_no_consent(self):
        self.record['consent']=False
        self.write()
        with self.assertRaises(ValueError):
            collect(self.root)

    def test_duplicate_field(self):
        self.file.write_text('{"schema":"a","schema":"b"}')
        with self.assertRaisesRegex(ValueError,"duplicate"):
            collect(self.root)

    def test_oversized(self):
        self.record['text']="t"*1001
        self.write()
        with self.assertRaises(ValueError):
            collect(self.root)

if __name__ == '__main__':
    unittest.main()
