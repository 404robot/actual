require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "ActualSqlite"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = "https://actualbudget.org"
  s.license      = package["license"]
  s.authors      = "The Actual Budget contributors"
  s.source       = { :git => "https://github.com/actualbudget/actual.git" }

  s.platforms    = { :ios => min_ios_version_supported }
  s.source_files = "cpp/**/*.{hpp,cpp}"
  # iOS ships SQLite; Android does not offer its copy to apps, so there it is
  # built from source (see android/CMakeLists.txt)
  s.libraries    = "sqlite3"
  s.pod_target_xcconfig = {
    "CLANG_CXX_LANGUAGE_STANDARD" => "c++20"
  }

  load "nitrogen/generated/ios/ActualSqlite+autolinking.rb"
  add_nitrogen_files(s)

  install_modules_dependencies(s)
end
