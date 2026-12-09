#define _GNU_SOURCE
#include <stdlib.h>
#include <string.h>
#include <sys/prctl.h>

/* Linux 6.4+: opt all current & future anonymous VMAs into Kernel Samepage Merging (KSM). */
#ifndef PR_SET_MEMORY_MERGE
#define PR_SET_MEMORY_MERGE 67
#endif

/* Disable Transparent Huge Pages for this process so 4KB page release & KSM merging work cleanly. */
#ifndef PR_SET_THP_DISABLE
#define PR_SET_THP_DISABLE 41
#endif

static int env_disabled(const char *name) {
    const char *v = getenv(name);
    if (!v || !*v) {
        return 0;
    }
    return strcmp(v, "0") == 0 || strcmp(v, "false") == 0 || strcmp(v, "FALSE") == 0 || strcmp(v, "off") == 0;
}

__attribute__((constructor))
static void walrus_memopt_init(void) {
    if (!env_disabled("WALRUS_DST_KSM")) {
        (void)prctl(PR_SET_MEMORY_MERGE, 1, 0, 0, 0);
    }
    if (!env_disabled("WALRUS_DST_DISABLE_THP")) {
        (void)prctl(PR_SET_THP_DISABLE, 1, 0, 0, 0);
    }
}
