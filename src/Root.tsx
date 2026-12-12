import React from "react";
import { Composition } from "remotion";
import { StarterTest, STARTER_FRAMES } from "./videos/_starter/test/StarterTest";
import { Dutchman, DUTCHMAN_FRAMES } from "./videos/dutchman/Dutchman";
import { Kuntilanak, KUNTILANAK_FRAMES } from "./videos/kuntilanak/Kuntilanak";
import { KuntilanakEp2, KUNTILANAK_EP2_FRAMES } from "./videos/kuntilanak-ep2/KuntilanakEp2";
import { GenderuwoPasarMalam, GENDERUWO_PASAR_MALAM_FRAMES } from "./videos/stok-ep06-genderuwo-pasar-malam/GenderuwoPasarMalam";
import { TuyulPomBensin, TUYUL_POM_BENSIN_FRAMES } from "./videos/stok-ep09-tuyul-pom-bensin/TuyulPomBensin";
import { PocongSekolah, POCONG_SEKOLAH_FRAMES } from "./videos/stok-ep12-pocong-sekolah/PocongSekolah";
import { JailangkungRumahTua, JAILANGKUNG_RUMAH_TUA_FRAMES } from "./videos/stok-ep15-jailangkung-rumah-tua/JailangkungRumahTua";
import { PocongTerminal, POCONG_TERMINAL_FRAMES } from "./videos/stok-ep18-pocong-terminal/PocongTerminal";
import { GenderuwoPohonAsem, GENDERUWO_POHON_ASEM_FRAMES } from "./videos/stok-ep21-genderuwo-pohon-asem/GenderuwoPohonAsem";
import { SusterNgesotRumahSakit, SUSTER_NGESOT_RUMAH_SAKIT_FRAMES } from "./videos/stok-ep24-suster-ngesot-rumah-sakit/SusterNgesotRumahSakit";
import { Jenglot, JENGLOT_FRAMES } from "./videos/stok-ep27-jenglot/Jenglot";
import { TanjakanEmen, TANJAKAN_EMEN_FRAMES } from "./videos/stok-ep29-tanjakan-emen/TanjakanEmen";
import { JanganMenunjukKuburan, JANGAN_MENUNJUK_KUBURAN_FRAMES } from "./videos/stok-ep31-jangan-menunjuk-kuburan/JanganMenunjukKuburan";
import { JailangkungBalaiDesa, JAILANGKUNG_BALAI_DESA_FRAMES } from "./videos/stok-ep34-jailangkung-balai-desa/JailangkungBalaiDesa";
import { BabiNgepet, BABI_NGEPET_FRAMES } from "./videos/stok-ep36-babi-ngepet/BabiNgepet";
import { JanganAmbilBungaKamboja, JANGAN_AMBIL_BUNGA_KAMBOJA_FRAMES } from "./videos/stok-ep41-jangan-ambil-bunga-kamboja/JanganAmbilBungaKamboja";
import { RumahHantuDarmo, RUMAH_HANTU_DARMO_FRAMES } from "./videos/stok-ep44-rumah-hantu-darmo/RumahHantuDarmo";
import { JanganMenyapuMalamHari, JANGAN_MENYAPU_MALAM_HARI_FRAMES } from "./videos/stok-ep45-jangan-menyapu-malam-hari/JanganMenyapuMalamHari";
import { JanganMenyebutNamaOrangMatiTengahMalam, JANGAN_MENYEBUT_NAMA_ORANG_MATI_TENGAH_MALAM_FRAMES } from "./videos/stok-ep48-jangan-menyebut-nama-orang-mati-tengah-malam/JanganMenyebutNamaOrangMatiTengahMalam";

import { Film as TikTokEdu03Film, FILM_FRAMES as TikTokEdu03Frames } from "./videos/tiktok-edukasi-ep03-tambora-musim-panas/Film";
import { Film as TikTokEdu06Film, FILM_FRAMES as TikTokEdu06Frames } from "./videos/tiktok-edukasi-ep06-catatan-curie/Film";
import { Film as TikTokEdu09Film, FILM_FRAMES as TikTokEdu09Frames } from "./videos/tiktok-edukasi-ep09-borobudur-hilang/Film";
import { Film as EduKartun03Film, FILM_FRAMES as EduKartun03Frames } from "./videos/edukasi-kartun-ep03-gelombang-sirup-boston/Film";
import { Film as EdukasiKartunEp02Film, FILM_FRAMES as EdukasiKartunEp02Frames } from "./videos/edukasi-kartun-ep02-banjir-bir-london/Film";
// Register each new short here, e.g.:
// <Composition id="MyShort" component={MyShort} durationInFrames={MY_FRAMES} fps={30} width={1080} height={1920} />
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="StarterTest" component={StarterTest} durationInFrames={STARTER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Dutchman" component={Dutchman} durationInFrames={DUTCHMAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Kuntilanak" component={Kuntilanak} durationInFrames={KUNTILANAK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KuntilanakEp2" component={KuntilanakEp2} durationInFrames={KUNTILANAK_EP2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GenderuwoPasarMalam" component={GenderuwoPasarMalam} durationInFrames={GENDERUWO_PASAR_MALAM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TuyulPomBensin" component={TuyulPomBensin} durationInFrames={TUYUL_POM_BENSIN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PocongSekolah" component={PocongSekolah} durationInFrames={POCONG_SEKOLAH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JailangkungRumahTua" component={JailangkungRumahTua} durationInFrames={JAILANGKUNG_RUMAH_TUA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PocongTerminal" component={PocongTerminal} durationInFrames={POCONG_TERMINAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GenderuwoPohonAsem" component={GenderuwoPohonAsem} durationInFrames={GENDERUWO_POHON_ASEM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SusterNgesotRumahSakit" component={SusterNgesotRumahSakit} durationInFrames={SUSTER_NGESOT_RUMAH_SAKIT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Jenglot" component={Jenglot} durationInFrames={JENGLOT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TanjakanEmen" component={TanjakanEmen} durationInFrames={TANJAKAN_EMEN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganMenunjukKuburan" component={JanganMenunjukKuburan} durationInFrames={JANGAN_MENUNJUK_KUBURAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JailangkungBalaiDesa" component={JailangkungBalaiDesa} durationInFrames={JAILANGKUNG_BALAI_DESA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BabiNgepet" component={BabiNgepet} durationInFrames={BABI_NGEPET_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganAmbilBungaKamboja" component={JanganAmbilBungaKamboja} durationInFrames={JANGAN_AMBIL_BUNGA_KAMBOJA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RumahHantuDarmo" component={RumahHantuDarmo} durationInFrames={RUMAH_HANTU_DARMO_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="JanganMenyapuMalamHari" component={JanganMenyapuMalamHari} durationInFrames={JANGAN_MENYAPU_MALAM_HARI_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="JanganMenyebutNamaOrangMatiTengahMalam" component={JanganMenyebutNamaOrangMatiTengahMalam} durationInFrames={JANGAN_MENYEBUT_NAMA_ORANG_MATI_TENGAH_MALAM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu03" component={TikTokEdu03Film} durationInFrames={TikTokEdu03Frames} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu06" component={TikTokEdu06Film} durationInFrames={TikTokEdu06Frames} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu09" component={TikTokEdu09Film} durationInFrames={TikTokEdu09Frames} fps={30} width={1080} height={1920} />
    <Composition id="EduKartun03" component={EduKartun03Film} durationInFrames={EduKartun03Frames} fps={30} width={1080} height={1920} />
    <Composition id="EdukasiKartunEp02" component={EdukasiKartunEp02Film} durationInFrames={EdukasiKartunEp02Frames} fps={30} width={1080} height={1920} />
  </>
);
