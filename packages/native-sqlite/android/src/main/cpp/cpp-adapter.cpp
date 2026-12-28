#include <fbjni/fbjni.h>
#include <jni.h>

#include "ActualSqliteOnLoad.hpp"

JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void*) {
  return facebook::jni::initialize(vm, [] {
    margelo::nitro::actualbudget::sqlite::registerAllNatives();
  });
}
