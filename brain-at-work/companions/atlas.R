# Shared helpers for the companions of "The brain at work".
# make_rng is the page's own generator (mulberry32), rewritten in R, so a companion
# reproduces the figures on the page exactly rather than something merely similar.
TWO32 <- 2^32; TWO31 <- 2^31
u32 <- function(x) x %% TWO32                                   # wrap to an unsigned 32-bit word
imul <- function(a, b) {                                        # JavaScript's Math.imul, in doubles
  a <- u32(a); b <- u32(b)
  al <- a %% 65536; ah <- (a - al) / 65536
  bl <- b %% 65536; bh <- (b - bl) / 65536
  u32(al * bl + u32((ah * bl + al * bh) * 65536))
}
# R's own bit operations work on signed 32-bit integers, which cannot hold these words,
# so each is split into two 16-bit halves that fit.
halves <- function(a) { a <- u32(a); lo <- a %% 65536; c(lo, (a - lo) / 65536) }
bitwXor32 <- function(a, b) { x <- halves(a); y <- halves(b)
  bitwXor(x[1], y[1]) + 65536 * bitwXor(x[2], y[2]) }
bitwOr32 <- function(a, b) { x <- halves(a); y <- halves(b)
  bitwOr(x[1], y[1]) + 65536 * bitwOr(x[2], y[2]) }
xorshift <- function(a, k) bitwXor32(a, floor(u32(a) / 2^k))    # a ^ (a >>> k)
make_rng <- function(seed) {
  a <- u32(seed); spare <- NULL
  u <- function() {
    a <<- u32(a + 0x6D2B79F5)
    t <- imul(xorshift(a, 15), bitwOr32(1, a))
    t <- bitwXor32(u32(t + imul(xorshift(t, 7), bitwOr32(61, t))), t)
    u32(xorshift(t, 14)) / TWO32
  }
  n <- function() {                                             # Box-Muller, the pair kept as the page keeps it
    if (!is.null(spare)) { s <- spare; spare <<- NULL; return(s) }
    r <- sqrt(-2 * log(1 - u())); th <- 2 * pi * u()
    spare <<- r * sin(th); r * cos(th)
  }
  list(u = u, n = n)
}
clamp <- function(v, a = 0, b = 1) pmin(pmax(v, a), b)
relu <- function(v) pmax(v, 0)
