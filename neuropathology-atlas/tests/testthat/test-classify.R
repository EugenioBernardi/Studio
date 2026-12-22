test_that("the stain comes from the title or closing parenthesis, not from the caption body", {
  expect_equal(classify_stain("1C1 PSP N1 PHF-1 14.jpg", "Tufted astrocytes. (PHF1 IHC)"), "Tau (PHF-1)")
  expect_equal(classify_stain("9 CBD 3", "Compare with the TDP-43 stain shown later."), NA_character_)
  expect_equal(classify_stain("2D1 ALS N11 Thoracic H&E.jpg", "Pallor of the CST."), "H&E")
  expect_equal(classify_stain("22D8 A12 TDP43 40X", "Punctate forms. (TDP-43 IHC)"), "TDP-43")
})
test_that("lookalike anatomical names stay apart", {
  expect_equal(classify_region("PSP dentate nucleus", NA), "Dentate nucleus")
  expect_equal(classify_region("AD dentate gyrus", NA), "Hippocampus")
  expect_equal(classify_region("PSP subthalamic", NA), "Subthalamic nucleus")
  expect_equal(classify_region("x", "The locus coeruleus is pale"), "Locus coeruleus")
})
test_that("astrocytic, neuritic and Lewy-like lesions are not confused", {
  expect_equal(classify_lesion("An astrocytic plaque is present"), "Astrocytic plaque")
  expect_equal(classify_lesion("A neuritic plaque is present"), "Neuritic plaque")
  expect_equal(classify_lesion("Lewy body-like hyaline inclusion"), NA_character_)
  expect_equal(classify_lesion(NA), NA_character_)
})
test_that("figure numbers and a-SYN do not trigger the wrong antibody", {
  expect_equal(classify_stain("25A1 DLBDz A-SYN SNigra 1", "Lewy bodies. (a-SYN IHC)"), "Alpha-synuclein")
  expect_equal(classify_stain("1C2 GGT L19 PHF1 2.jpg", "Low magnification. (PHF IHC)"), "Tau (PHF-1)")
  expect_equal(classify_stain("4B7 AD L5 100X", "Wisps in some plaques. (BAP IHC)"), "Amyloid-beta")
})
test_that("text about sections that are not shown does not label the image", {
  cap <- "The occipital lobe is atrophic. ---- Not shown: Lewy bodies were absent in the midbrain."
  expect_equal(classify_region("x", cap), "Occipital cortex")
  expect_equal(classify_lesion(cap), NA_character_)
})
test_that("synaptophysin and synuclein are kept apart", {
  expect_equal(classify_stain("12D1 PSP N10 SYNaptophysin 2X", "Aggregates. (SYN IHC)"), "Synaptophysin")
  expect_equal(classify_stain("21B MSA (Case 21) a syn  A", "Deposit"), "Alpha-synuclein")
})
