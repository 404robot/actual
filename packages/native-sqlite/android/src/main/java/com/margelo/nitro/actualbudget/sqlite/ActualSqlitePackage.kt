package com.margelo.nitro.actualbudget.sqlite

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfoProvider

// Has no modules of its own: React Native autolinks packages, and this one
// loads the C++ library that registers the Nitro modules.
class ActualSqlitePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? = null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
    ReactModuleInfoProvider { emptyMap() }

  companion object {
    init {
      ActualSqliteOnLoad.initializeNative()
    }
  }
}
