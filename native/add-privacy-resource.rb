require "xcodeproj"
project = Xcodeproj::Project.open("ios/App/App.xcodeproj")
target = project.targets.find { |t| t.name == "App" } or abort "App target missing"
group = project.main_group.find_subpath("App", false) or abort "App group missing"
ref = group.files.find { |f| f.path == "PrivacyInfo.xcprivacy" } || group.new_file("PrivacyInfo.xcprivacy")
target.resources_build_phase.add_file_reference(ref, true)
source = group.files.find { |f| f.path == "CMFDocumentsPlugin.swift" } || group.new_file("CMFDocumentsPlugin.swift")
target.source_build_phase.add_file_reference(source, true)
license = group.files.find { |f| f.path == "CMFLicensePlugin.swift" } || group.new_file("CMFLicensePlugin.swift")
target.source_build_phase.add_file_reference(license, true)
project.save
