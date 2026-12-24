theory IIT_Likeness
  imports Main "HOL-Combinatorics.Transposition" Complex_Main
begin

text \<open>Likeness between experiences after hub loss, for networks of any size.
  W i j describes the link from unit i to unit j (its strength, or anything else), s the state.
  E gives the content of the experience and d the distance between two contents. The only assumptions:
  renaming the units renames the content, and distance does not depend on the names.\<close>

locale content =
  fixes E :: "('u \<Rightarrow> 'u \<Rightarrow> 'w) \<Rightarrow> ('u \<Rightarrow> bool) \<Rightarrow> 'c"
    and ren :: "('u \<Rightarrow> 'u) \<Rightarrow> 'c \<Rightarrow> 'c"
    and d :: "'c \<Rightarrow> 'c \<Rightarrow> real"
  assumes names: "bij p \<Longrightarrow> E (\<lambda>i j. W (p i) (p j)) (\<lambda>i. s (p i)) = ren p (E W s)"
    and nameless: "bij p \<Longrightarrow> d (ren p x) (ren p y) = d x y"
begin

definition only where "only u = (\<lambda>i. i = u)"

definition BLIND where (* the network does not tell a from b *)
  "BLIND W a b \<longleftrightarrow> (\<forall>i j. W (transpose a b i) (transpose a b j) = W i j)"

definition KILL where (* all links of the units in H are gone *)
  "KILL z H W = (\<lambda>i j. if i \<in> H \<or> j \<in> H then z else W i j)"

theorem blind_no_likeness:
  assumes "BLIND W a b" "v \<noteq> a" "v \<noteq> b"
  shows "d (E W (only v)) (E W (only a)) = d (E W (only v)) (E W (only b))"
proof -
  let ?p = "transpose a b"
  have b: "bij ?p" by simp
  have W: "(\<lambda>i j. W (?p i) (?p j)) = W" using assms(1) by (auto simp: BLIND_def)
  have v: "(\<lambda>i. only v (?p i)) = only v"
    using assms(2,3) by (auto simp: only_def transpose_def fun_eq_iff)
  have a: "(\<lambda>i. only a (?p i)) = only b"
    by (auto simp: only_def transpose_def fun_eq_iff)
  have "ren ?p (E W (only v)) = E W (only v)" using names[OF b, of W "only v"] W v by simp
  moreover have "ren ?p (E W (only a)) = E W (only b)" using names[OF b, of W "only a"] W a by simp
  ultimately show ?thesis using nameless[OF b, of "E W (only v)" "E W (only a)"] by simp
qed

corollary hub_loss_ends_likeness: (* only the links of the hub told a from b *)
  assumes "a \<notin> H" "b \<notin> H" "v \<noteq> a" "v \<noteq> b"
    and "\<And>i j. i \<notin> H \<Longrightarrow> j \<notin> H \<Longrightarrow> W (transpose a b i) (transpose a b j) = W i j"
  shows "d (E (KILL z H W) (only v)) (E (KILL z H W) (only a)) =
         d (E (KILL z H W) (only v)) (E (KILL z H W) (only b))"
proof (rule blind_no_likeness)
  have m: "transpose a b i \<in> H \<longleftrightarrow> i \<in> H" for i using assms(1,2) by (auto simp: transpose_def)
  show "BLIND (KILL z H W) a b" using assms(5) by (auto simp: BLIND_def KILL_def m)
qed (use assms in auto)

corollary likeness_left_needs_links: (* meaning that is left must sit in links outside the hub *)
  assumes "a \<notin> H" "b \<notin> H" "v \<noteq> a" "v \<noteq> b"
    and "d (E (KILL z H W) (only v)) (E (KILL z H W) (only a)) \<noteq>
         d (E (KILL z H W) (only v)) (E (KILL z H W) (only b))"
  shows "\<exists>i j. i \<notin> H \<and> j \<notin> H \<and> W (transpose a b i) (transpose a b j) \<noteq> W i j"
  using hub_loss_ends_likeness[of a H b v W z] assms by blast

end

text \<open>The assumptions can be met, and a hub can create the likeness that its loss ends:
  here the content of an experience is the set of units that the active units reach.\<close>

definition reach :: "(nat \<Rightarrow> nat \<Rightarrow> bool) \<Rightarrow> (nat \<Rightarrow> bool) \<Rightarrow> nat set" where
  "reach W s = {j. \<exists>i. s i \<and> W i j}"

interpretation ex: content reach "\<lambda>p X. {j. p j \<in> X}" "\<lambda>X Y. if X = Y then 0 else 1"
proof
  fix p :: "nat \<Rightarrow> nat" and W s
  assume b: "bij p"
  show "reach (\<lambda>i j. W (p i) (p j)) (\<lambda>i. s (p i)) = {j. p j \<in> reach W s}"
    unfolding reach_def using bij_is_surj[OF b] by (auto simp: surj_def) metis
next
  fix p :: "nat \<Rightarrow> nat" and x y :: "nat set"
  assume b: "bij p"
  have "{j. p j \<in> x} = {j. p j \<in> y} \<longleftrightarrow> x = y"
    using surj_image_vimage_eq[OF bij_is_surj[OF b]] unfolding vimage_def by metis
  then show "(if {j. p j \<in> x} = {j. p j \<in> y} then 0 else 1 :: real) = (if x = y then 0 else 1)" by simp
qed

lemma hub_can_make_likeness: (* 0 = duck seen, 1 = duck heard, 2 = dog heard, 9 = hub unit of the duck *)
  defines "W \<equiv> \<lambda>i j. (i = 0 \<or> i = 1) \<and> j = (9::nat)"
  shows "(if reach W (ex.only 0) = reach W (ex.only 1) then 0 else 1 :: real) <
         (if reach W (ex.only 0) = reach W (ex.only 2) then 0 else 1)"
  unfolding W_def reach_def ex.only_def by (auto simp: set_eq_iff)

end
