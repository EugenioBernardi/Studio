# Shared by the atlas pages.
knitr::opts_chunk$set(echo = FALSE, message = FALSE, warning = FALSE)
source("R/render.R")
wu <- load_catalogue(); papers <- readr::read_csv("data/paper_figures.csv", show_col_types = FALSE)
W <- function(id, look_for) atlas_figure(wu, id, look_for)
P <- function(id, look_for) htmltools::div(class = "fig-grid single", paper_figure(papers, id, look_for))
grid <- function(...) htmltools::div(class = "fig-grid", ...)
