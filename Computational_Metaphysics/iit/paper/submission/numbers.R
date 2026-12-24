# Recomputes the key numbers of the paper from the raw CSV files, independently of sim/summarise.py.
# Run from this folder:  Rscript numbers.R      or source it from rewrite.Rmd
read_all <- function(pattern) {
  f <- list.files("../../results", pattern, full.names = TRUE)
  do.call(rbind, lapply(f, read.csv, colClasses = c(main_h = "character", main_l = "character", main_d = "character", main = "character")[
    intersect(c("main_h", "main_l", "main_d", "main"), names(read.csv(f[1], nrows = 1)))]))
}
med <- function(x, d = 2) formatC(median(x, na.rm = TRUE), format = "f", digits = d)
iqr <- function(x, d = 2) paste(formatC(quantile(x, c(.25, .75), na.rm = TRUE), format = "f", digits = d), collapse = " to ")
share <- function(x) sprintf("%d of %d (%.1f%%)", sum(x), length(x), 100 * mean(x))
boot <- function(a, b, B = 4000) {            # 95% interval for a difference of medians
  a <- a[!is.na(a)]; b <- b[!is.na(b)]
  d <- replicate(B, median(sample(a, replace = TRUE)) - median(sample(b, replace = TRUE)))
  paste(formatC(quantile(d, c(.025, .975)), format = "f", digits = 2), collapse = " to ")
}
set.seed(1)

# 1. five units: hub inside or outside the healthy subject (2023 formalism only)
five <- subset(read_all("^lesion_IIT_4_0_2023.*csv$"), tied == 0)
five_in <- subset(five, hub_in == 1); five_out <- subset(five, hub_in == 0)

# 2. larger networks: subjects of four or more units
big <- subset(read_all("^large_.*csv$"), cond == "dead" & tied == 0 & size_h >= 4)
big_in <- subset(big, hub_in == 1); big_out <- subset(big, hub_in == 0)

# 3. which experiences are alike
sim <- subset(read_all("^similarity_.*csv$"), tied == 0)
sim_in <- subset(sim, hub_share >= .5); sim_out <- subset(sim, hub_share == 0)

# 4. graded loss
fade <- read_all("^atrophy_IIT_4_0_2023.*csv$")
fade_at <- function(x) subset(fade, abs(g - x) < 1e-9)

if (sys.nframe() == 0) {
  cat("Five units, hub inside:", share(five$hub_in == 1), "\n")
  cat("  change of content, inside:", med(five_in$distance), "| outside:", med(five_out$distance, 3), "(", iqr(five_out$distance, 3), ")\n")
  cat("Larger subjects: inside", nrow(big_in), "outside", nrow(big_out), "\n")
  cat("  sensory content found again, inside:", med(big_in$kept_soft), "(", iqr(big_in$kept_soft), ") | outside:",
      med(big_out$kept_soft), "(", iqr(big_out$kept_soft), ") | difference", boot(big_in$kept_soft, big_out$kept_soft), "\n")
  cat("Similarity: inside", nrow(sim_in), "never inside", nrow(sim_out), "\n")
  cat("  agreement, inside:", med(sim_in$geom), "(", iqr(sim_in$geom), ") | never:", med(sim_out$geom), "(", iqr(sim_out$geom),
      ") | difference", boot(sim_in$geom, sim_out$geom), "\n")
  cat("Graded loss:", nrow(fade_at(0)), "networks; 10% loss:", med(fade_at(.9)$distance), "| 25% loss:", med(fade_at(.75)$distance),
      "| still spans both senses at the end:", share(fade_at(0)$unified == 1), "\n")
}
