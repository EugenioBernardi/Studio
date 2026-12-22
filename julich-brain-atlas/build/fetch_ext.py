"""Download the atlases that fill the gaps of Julich-Brain v3.1 (needs network, about 300 MB).
usage: python fetch_ext.py <ext_dir>"""
import sys, os, urllib.request
X = sys.argv[1].rstrip('/') + '/'; os.makedirs(X, exist_ok=True)
T = 'https://templateflow.s3.amazonaws.com/tpl-MNI152NLin%s/tpl-MNI152NLin%s_'; A, F = T % (('2009cAsym',) * 2), T % (('6Asym',) * 2)
FILES = {
    'cit168_prob.nii.gz': 'https://osf.io/download/w8zq2/',                                                        # CIT168 v1.1, CC BY 4.0
    'hth_labels_0.5mm.nii.gz': 'https://zenodo.org/api/records/3942115/files/MNI152b_atlas_labels_0.5mm.nii.gz/content',  # Neudorfer 2020, CC BY 4.0
    'aan_all.nii': 'https://zenodo.org/api/records/8161638/files/AAN_Brainstem_MNI152_1mm_v2p0.nii/content',        # Harvard AAN v2, CC0
    'suit_prob.nii': 'https://raw.githubusercontent.com/DiedrichsenLab/cerebellar_atlases/6857dfa732de6dd60c94da2f84d0b15ccf316618/Diedrichsen_2009/atl-Anatom_space-MNI_probseg.nii',  # CC BY
    'massp.nii.gz': A + 'atlas-MASSP20_res-1_dseg.nii.gz',                                                          # MASSP 2.0, CC BY 4.0
    'hospa_th25.nii.gz': A + 'atlas-HOSPA_seg-th25_res-1_dseg.nii.gz',                                              # Harvard-Oxford, CC BY-SA 4.0
    'hocpa_prob.nii.gz': F + 'atlas-HOCPA_res-1_probseg.nii.gz', 'hocpa_prob.tsv': F + 'atlas-HOCPA_probseg.tsv',
    'xfm_6to2009c.h5': A + 'from-MNI152NLin6Asym_mode-image_xfm.h5'}
for name, url in FILES.items():
    if not os.path.exists(X + name): urllib.request.urlretrieve(url, X + name + '.part'); os.rename(X + name + '.part', X + name)
    print(name, os.path.getsize(X + name), flush=True)
