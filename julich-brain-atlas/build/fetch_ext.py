"""Download the atlases that fill the gaps of Julich-Brain v3.1 (needs network, about 4 GB, most of it NextBrain).
usage: python fetch_ext.py <ext_dir>"""
import sys, os, glob, shutil, zipfile, urllib.request
X = sys.argv[1].rstrip('/') + '/'; os.makedirs(X, exist_ok=True)
T = 'https://templateflow.s3.amazonaws.com/tpl-MNI152NLin%s/tpl-MNI152NLin%s_'; A, F = T % (('2009cAsym',) * 2), T % (('6Asym',) * 2)
FILES = {
    'cit168_prob.nii.gz': 'https://osf.io/download/w8zq2/',                                                        # CIT168 v1.1, CC BY 4.0
    'hth_labels_0.5mm.nii.gz': 'https://zenodo.org/api/records/3942115/files/MNI152b_atlas_labels_0.5mm.nii.gz/content',  # Neudorfer 2020, CC BY 4.0
    'aan_all.nii': 'https://zenodo.org/api/records/8161638/files/AAN_Brainstem_MNI152_1mm_v2p0.nii/content',        # Harvard AAN v2, CC0
    'suit_prob.nii': 'https://raw.githubusercontent.com/DiedrichsenLab/cerebellar_atlases/6857dfa732de6dd60c94da2f84d0b15ccf316618/Diedrichsen_2009/atl-Anatom_space-MNI_probseg.nii',  # CC BY
    'massp.nii.gz': A + 'atlas-MASSP20_res-1_dseg.nii.gz',                                                          # MASSP 2.0, CC BY 4.0
    'hocpa_prob.nii.gz': F + 'atlas-HOCPA_res-1_probseg.nii.gz', 'hocpa_prob.tsv': F + 'atlas-HOCPA_probseg.tsv',  # Harvard-Oxford, CC BY-SA 4.0
    'xfm_6to2009c.h5': A + 'from-MNI152NLin6Asym_mode-image_xfm.h5'}
FS = 'https://surfer.nmr.mgh.harvard.edu/fswiki/SubfieldAtlasesICBMspace?action=AttachFile&do=get&target='; AL = 'https://allen-atlas-assets.s3.amazonaws.com/'; CB = 'https://raw.githubusercontent.com/DiedrichsenLab/cerebellar_atlases/6857dfa732de6dd60c94da2f84d0b15ccf316618/'
FILES.update({
    'allen_ahra2_sub.nii.gz': AL + 'annotation-sets/hmba-adult-human-ahrav2subcortical-annotation/2025/annotations_compressed_700.nii.gz',  # Allen, CC BY 4.0
    'allen_hmba_bg.nii.gz': AL + 'annotation-sets/hmba-adult-human-hombabg-annotation/2025/annotations_compressed_700.nii.gz',
    'homba.csv': AL + 'terminologies/hmba-mammalian-homba-terminology/2025/terminology.csv',
    'buckner7.nii': CB + 'Buckner_2011/atl-Buckner7_space-MNI_dseg.nii',                                            # Buckner 2011, CC BY
    'nettekoven32.nii': CB + 'Nettekoven_2024/atl-NettekovenSym32_space-MNI_dseg.nii', 'nettekoven32.lut': CB + 'Nettekoven_2024/atl-NettekovenSym32.lut'})  # CC BY
def fetch(name, url):
    if not os.path.exists(X + name): urllib.request.urlretrieve(url, X + name + '.part'); os.rename(X + name + '.part', X + name)
    print(name, os.path.getsize(X + name), flush=True)
for name, url in FILES.items(): fetch(name, url)

# archives: FreeSurfer subfields (FreeSurfer licence), HCP-1065 tracts (Yeh 2022, CC BY-SA 4.0), NextBrain (CC0)
H = 'https://github.com/data-others/atlas/releases/download/hcp1065/hcp1065_%s.zip'
def unzip(name, url, folder=None, rename=None):
    fetch(name, url); z = zipfile.ZipFile(X + name)
    if folder: z.extractall(X + folder)
    for old, new in (rename or {}).items():
        m = next(n for n in z.namelist() if n.endswith(old)); open(X + new, 'wb').write(z.read(m))
unzip('fs_Brainstem.zip', FS + 'Brainstem.zip', rename={'BrainstemProbs.MNIsymSpace.nii.gz': 'fs_brainstem.nii.gz'})
unzip('fs_HippoAmyg.zip', FS + 'HippoAmyg.zip', rename={'left.nii.gz': 'fs_hippoamyg.left.nii.gz', 'right.nii.gz': 'fs_hippoamyg.right.nii.gz', 'names.txt': 'fs_hippoamyg.names.txt'})
unzip('trk.zip', H % 'avg_tracts_trk', 'trk'); unzip('avg.zip', H % 'avg_tracts_nifti', 'tract_avg'); unzip('prob.zip', H % 'prob_coverage_nifti', 'tract_all')
os.makedirs(X + 'tract_prob', exist_ok=True)
for f in glob.glob(X + 'tract_all/**/*.nii.gz', recursive=True): shutil.copy(f, X + 'tract_prob/')
unzip('nextbrain.zip', 'https://ndownloader.figshare.com/files/42561616', rename={'atlas.labels.argmax.nii.gz': 'nextbrain_argmax.nii.gz', 'lut.freeview.txt': 'nextbrain_lut.txt'})
# the probability files are inside a 2.5 GB archive of code
unzip('nextbrain_code.zip', 'https://ndownloader.figshare.com/files/42561625'); os.makedirs(X + 'nb', exist_ok=True); z = zipfile.ZipFile(X + 'nextbrain_code.zip')
for n in z.namelist():
    b = os.path.basename(n)
    if (b.startswith('label_') and b.endswith('.npz')) or b == 'atlas_names_and_labels.yaml': open(X + 'nb/' + b, 'wb').write(z.read(n))
