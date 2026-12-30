const fitrah = 'https://nu.or.id/syariah/tuntunan-praktis-zakat-fitrah-jWpVw';
const fidyah =
    'https://nu.or.id/ramadhan/panduan-lengkap-membayar-fidyah-puasa-cara-niat-takaran-hingga-penyaluran-Yrkjr';

export type Answer = {
    title: string;
    text: string;
    arabic?: string;
    latin?: string;
    source?: string;
};

export const intentions: Record<string, Answer> = {
    Fitrah: {
        title: 'Zakat fitrah untuk diri sendiri',
        arabic: 'نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ الْفِطْرِ عَنْ نَفْسِيْ فَرْضًا لِلّٰهِ تَعَالَى',
        latin: 'Nawaitu an ukhrija zakâtal fithri ‘an nafsî fardhan lillâhi ta’âlâ.',
        text: 'Aku niat mengeluarkan zakat fitrah untuk diriku sendiri, fardu karena Allah Ta‘ala.',
        source: fitrah,
    },
    Keluarga: {
        title: 'Zakat fitrah untuk diri dan keluarga',
        arabic: 'نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ الْفِطْرِ عَنِّيْ وَعَنْ جَمِيْعِ مَا تَلْزَمُنِيْ نَفَقَاتُهُمْ شَرْعًا فَرْضًا لِلّٰهِ تَعَالَى',
        latin: 'Nawaitu an ukhrija zakâtal fithri ‘annî wa ‘an jamî‘i mâ talzamunî nafaqâtuhum syar‘an fardhan lillâhi ta’âlâ.',
        text: 'Aku niat mengeluarkan zakat fitrah untuk diriku dan semua orang yang wajib kunafkahi, fardu karena Allah Ta‘ala.',
        source: fitrah,
    },
    Mal: {
        title: 'Zakat mal · contoh niat dalam hati',
        text: 'Aku berniat menunaikan zakat yang wajib atas hartaku karena Allah Ta‘ala.',
        source: 'https://nu.or.id/syariah/lupa-niat-zakat-begini-kajian-fiqihnya-NsrEt',
    },
    Fidyah: {
        title: 'Fidyah bagi lansia atau orang sakit yang tak mampu lagi berpuasa',
        arabic: 'نَوَيْتُ أَنْ أُخْرِجَ هٰذِهِ الْفِدْيَةَ لِإِفْطَارِ صَوْمِ رَمَضَانَ فَرْضًا لِلّٰهِ تَعَالَى',
        latin: 'Nawaitu an ukhrija hâdzihil fidyata li ifthâri shaumi Ramadhâna fardhan lillâhi ta’âlâ.',
        text: 'Aku niat mengeluarkan fidyah ini karena tidak berpuasa di bulan Ramadan, fardu karena Allah Ta‘ala.',
        source: fidyah,
    },
    Infaq: {
        title: 'Infaq sukarela · contoh niat dalam hati',
        text: 'Aku berniat menginfakkan sebagian hartaku dengan ikhlas karena Allah Ta‘ala. Ini contoh dalam bahasa Indonesia, bukan bacaan wajib.',
    },
};

const recipients =
    'Zakat disalurkan kepada delapan golongan: fakir, miskin, amil, mualaf, riqab (hamba sahaya yang ingin merdeka), gharim (orang yang terlilit utang yang memenuhi syarat), fi sabilillah, dan ibnu sabil (musafir yang kehabisan bekal).';
const general =
    'Zakat wajib bagi Muslim yang memenuhi syarat. Zakat fitrah dihitung per orang menjelang Idulfitri. Zakat mal dihitung dari harta yang mencapai batas minimum (nisab), dengan ketentuan sesuai jenis hartanya.';

export function askZaki(question: string, previous?: string): Answer | string {
    const q = question.toLowerCase();
    const mal = /\bma[’']?a?l\b|harta|emas|nish?ab|haul|tabungan/.test(q);
    const wantsNiat = /niat|lafal|bacaan/.test(q);
    let topic: string | undefined;
    if (/\bfid(?:y|i)ah?\b/.test(q)) topic = 'Fidyah';
    else if (/\binfa[kq]|sedekah/.test(q)) topic = 'Infaq';
    else if (/fitr/.test(q)) topic = 'Fitrah';
    else if (mal) topic = 'Mal';
    else if (/zakat|asnaf|mustahi/.test(q)) topic = 'Zakat';
    else if (wantsNiat && /keluarga|tanggungan/.test(q)) topic = 'Fitrah';
    else if (!wantsNiat && /puasa|hamil|menyusui|qadh?a/.test(q))
        topic = 'Fidyah';
    else if (
        /^(niat(nya)?|bacaan niat)\W*$/.test(q) ||
        /berapa|kapan|siapa|hukum|syarat|takaran|penerima|beras/.test(q)
    )
        topic = previous ?? (wantsNiat ? 'Fitrah' : undefined);

    if (wantsNiat && topic) {
        if (topic === 'Fidyah' && /hamil|menyusui|meninggal|qadh?a/.test(q))
            return {
                title: topic,
                text: 'Niat fidyah berbeda menurut sebabnya. Lihat bagian “Tata Cara Niat Fidyah” di NU Online untuk bacaan sesuai keadaanmu.',
                source: fidyah,
            };
        if (topic === 'Fitrah' || topic === 'Zakat') {
            if (/keluarga|tanggungan/.test(q)) return 'Keluarga';
            if (/anak|istri|wakil/.test(q))
                return {
                    title: 'Fitrah',
                    text: 'Bacaan niat untuk istri, anak laki-laki, anak perempuan, atau orang yang diwakilkan berbeda. Pilih bacaan yang sesuai di bagian “Niat Zakat Fitrah” di NU Online.',
                    source: fitrah,
                };
            return 'Fitrah';
        }
        if (intentions[topic]) return topic;
    }
    if (topic === 'Keluarga') topic = 'Fitrah';
    const title = topic ?? 'Pertanyaan lain';
    if (/fitr/.test(q) && mal) return { title: 'Zakat', text: general };
    if (topic === 'Fidyah') {
        let text =
            'Fidyah adalah pemberian makanan kepada fakir atau miskin. Menurut mazhab Syafi’i, lansia dan orang sakit yang tidak diharapkan sembuh dan tak mampu berpuasa memberi satu mud makanan pokok per hari yang ditinggalkan. Sakit sementara biasanya cukup dengan qadha setelah pulih.';
        if (/penerima|menerima|berhak|kepada siapa/.test(q))
            text =
                'Fidyah diberikan kepada fakir atau miskin. Satu mud untuk satu hari diberikan utuh kepada satu orang. Fidyah beberapa hari boleh diberikan kepada orang yang sama.';
        else if (/hamil|menyusui/.test(q))
            text =
                'Menurut mazhab Syafi’i, bila ibu tidak puasa hanya karena khawatir atas anaknya, ia wajib qadha dan fidyah. Bila khawatir atas dirinya atau dirinya sekaligus anaknya, ia wajib qadha saja.';
        else if (/kapan|waktu/.test(q))
            text =
                'Bagi lansia yang tidak mampu berpuasa, fidyah tiap hari boleh dibayar mulai malam hari itu setelah matahari terbenam, atau sesudahnya. Jangan membayarnya sebelum Ramadan.';
        return { title, text, source: fidyah };
    }
    if (topic === 'Infaq')
        return {
            title,
            text: 'Berbeda dengan zakat yang wajib jika syaratnya terpenuhi, infaq sukarela bisa kamu berikan kapan saja dan berapa saja sesuai kemampuan. Misalnya, menyisihkan uang untuk tetangga yang membutuhkan atau untuk masjid.',
        };
    if (topic && /penerima|menerima|berhak|mustahi|asnaf|kepada siapa/.test(q))
        return { title, text: recipients, source: fitrah };
    if (topic === 'Mal')
        return {
            title,
            text: 'Zakat mal adalah zakat atas harta. Contohnya, untuk emas simpanan yang mencapai nisab 85 gram selama satu tahun hijriah (haul), zakatnya 2,5% dari seluruh simpanan. Jadi, untuk 100 gram emas, zakatnya 2,5 gram. Ketentuan hasil pertanian berbeda.',
        };
    if (topic === 'Fitrah' && /berapa|takaran|kilo|\bkg\b/.test(q))
        return {
            title,
            source: fitrah,
            text: 'Per orang, keluarkan satu sha’ makanan pokok. Panduan NU Online memperkirakannya sekitar 2,7–3 kg. Untuk takaran beras di masjidmu, ikuti arahan amil setempat.',
        };
    if (topic === 'Fitrah' && /kapan|waktu/.test(q))
        return {
            title,
            source: fitrah,
            text: 'Zakat fitrah boleh ditunaikan sejak awal Ramadan. Waktu paling utama adalah setelah terbit fajar pada hari Idulfitri, sebelum salat Id.',
        };
    if (
        topic === 'Fitrah' ||
        (topic === 'Zakat' && /ramadan|idul|lebaran/.test(q))
    )
        return {
            title: 'Fitrah',
            source: fitrah,
            text: 'Zakat fitrah wajib bagi Muslim yang menjumpai akhir Ramadan dan awal Syawal serta punya kelebihan makanan untuk diri dan tanggungannya pada hari dan malam Idulfitri. Takarannya satu sha’ makanan pokok per orang. Boleh dibayar sejak awal Ramadan, paling utama sebelum salat Idulfitri.',
        };
    if (topic === 'Zakat') return { title, text: general };
    return {
        title,
        text: 'Aku belum punya jawaban untuk itu. Coba pilih topik di bawah atau tanyakan kondisi khususmu kepada amil atau ustaz.',
    };
}
